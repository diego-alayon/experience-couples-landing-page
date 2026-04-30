import { gsap } from 'gsap';
import { computed, onBeforeUnmount, onMounted, ref, type Ref } from 'vue';
import { useGL } from '~/composables/useGL';
import { MediaPlane } from '~/utils/MediaPlane';
import { useGalleryStore } from '~/stores/gallery';
import { projects } from '~/content/projects';

const GAP_PX = 24;
const SLIDE_W_RATIO = 0.32;
const SLIDE_H_RATIO = 0.7;
const DAMPING_S = 0.08;
const POS_LERP = 0.1;
const WHEEL_FACTOR = 0.0015;
const SNAP_IDLE_MS = 100;
const OPACITY_FALLOFF = 0.6;
const DRAG_THRESHOLD_PX = 5;

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const clamp = (v: number, lo: number, hi: number): number =>
  Math.max(lo, Math.min(hi, v));
const reduceMotion = (): boolean =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function useGallery(galleryEl: Ref<HTMLElement | null>) {
  const store = useGalleryStore();
  const maxIndex = projects.length - 1;
  const wasDragged = ref(false);
  let stopTickerImpl: (() => void) | null = null;

  let cleanup: (() => void) | null = null;

  onMounted(() => {
    const gl = useGL();

    let s = store.activeIndex;
    let sTarget = store.activeIndex;
    let lastInputT = 0;
    let dragging = false;
    let lastX = 0;
    let downX = 0;
    let activePointerId: number | null = null;

    const slideW = (): number => window.innerWidth * SLIDE_W_RATIO;
    const slideH = (): number => window.innerHeight * SLIDE_H_RATIO;

    const planes: MediaPlane[] = [];
    for (const p of projects) {
      let plane = store.getPlane(p.slug);
      if (!plane) {
        plane = new MediaPlane(p.src, null);
        gl.addPlane(plane);
        store.registerPlane(p.slug, plane);
      } else {
        // Returning from a detail page: kill any tweens still running
        // on this plane's uniforms/transform so the carousel reclaims
        // a clean state.
        gsap.killTweensOf(plane.uniforms.uClip);
        gsap.killTweensOf(plane.uniforms.uProgress);
        gsap.killTweensOf(plane.mesh.position);
        gsap.killTweensOf(plane.mesh.scale);
        gsap.killTweensOf(plane.uniforms.uPlaneSize.value);
        plane.uniforms.uProgress.value = 0;
        plane.setTarget(null);
        plane.locked = false;
        // Reverse-shutter only if a previous close left this plane
        // partially closed (e.g., browser back without our collapse
        // animation). The collapse-and-go-back path already opens
        // them in sync with the active plane's shrink.
        if (plane.uniforms.uClip.value > 0.001) {
          gsap.to(plane.uniforms.uClip, {
            value: 0,
            duration: 1.0,
            ease: 'power2.inOut',
          });
        }
      }
      planes.push(plane);
    }

    const tick = (): void => {
      if (reduceMotion()) {
        s = sTarget;
      } else {
        s = lerp(s, sTarget, DAMPING_S);
        if (
          !dragging &&
          performance.now() - lastInputT > SNAP_IDLE_MS &&
          sTarget !== Math.round(sTarget)
        ) {
          sTarget = Math.round(sTarget);
        }
      }

      const sw = slideW();
      const sh = slideH();
      const step = sw + GAP_PX;
      planes.forEach((plane, i) => {
        const d = Math.abs(i - s);
        const tx = (i - s) * step;
        plane.mesh.position.x = reduceMotion()
          ? tx
          : lerp(plane.mesh.position.x, tx, POS_LERP);
        plane.mesh.position.y = 0;
        plane.mesh.scale.set(sw, sh, 1);
        plane.uniforms.uPlaneSize.value.set(sw, sh);
        plane.uniforms.uOpacity.value = Math.max(0, 1 - OPACITY_FALLOFF * d);
      });

      store.activeIndex = clamp(Math.round(s), 0, maxIndex);
    };
    gsap.ticker.add(tick);
    stopTickerImpl = (): void => {
      gsap.ticker.remove(tick);
    };

    const onWheel = (e: WheelEvent): void => {
      e.preventDefault();
      sTarget = clamp(sTarget + e.deltaY * WHEEL_FACTOR, 0, maxIndex);
      lastInputT = performance.now();
    };
    const onPointerDown = (e: PointerEvent): void => {
      dragging = true;
      activePointerId = e.pointerId;
      lastX = e.clientX;
      downX = e.clientX;
      wasDragged.value = false;
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      lastInputT = performance.now();
    };
    const onPointerMove = (e: PointerEvent): void => {
      if (!dragging || e.pointerId !== activePointerId) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      sTarget = clamp(sTarget - dx / (slideW() + GAP_PX), 0, maxIndex);
      if (Math.abs(e.clientX - downX) > DRAG_THRESHOLD_PX) {
        wasDragged.value = true;
      }
      lastInputT = performance.now();
    };
    const endDrag = (e: PointerEvent): void => {
      if (e.pointerId !== activePointerId) return;
      dragging = false;
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      activePointerId = null;
      lastInputT = performance.now();
    };
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        sTarget = clamp(sTarget - 1, 0, maxIndex);
        lastInputT = performance.now();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        sTarget = clamp(sTarget + 1, 0, maxIndex);
        lastInputT = performance.now();
      }
    };

    const el = galleryEl.value;
    if (el) {
      el.addEventListener('wheel', onWheel, { passive: false });
      el.addEventListener('pointerdown', onPointerDown);
      el.addEventListener('pointermove', onPointerMove);
      el.addEventListener('pointerup', endDrag);
      el.addEventListener('pointercancel', endDrag);
      el.addEventListener('keydown', onKeyDown);
    }

    cleanup = (): void => {
      if (stopTickerImpl) stopTickerImpl();
      stopTickerImpl = null;
      if (!el) return;
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerup', endDrag);
      el.removeEventListener('pointercancel', endDrag);
      el.removeEventListener('keydown', onKeyDown);
    };
  });

  onBeforeUnmount(() => {
    if (cleanup) cleanup();
  });

  return {
    activeIndex: computed(() => store.activeIndex),
    activeProject: computed(() => store.activeProject),
    total: projects.length,
    wasDragged,
    // Stop the carousel tick — used by the click-to-open transition so
    // GSAP can take over plane.position/scale without the lerp fighting.
    stopTicker: (): void => {
      if (stopTickerImpl) stopTickerImpl();
      stopTickerImpl = null;
    },
  };
}
