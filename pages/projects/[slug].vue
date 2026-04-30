<script setup lang="ts">
import { onBeforeUnmount, onMounted, useTemplateRef } from 'vue';
import { useRoute } from 'vue-router';
import { navigateTo, useNuxtApp } from '#app';
import { gsap } from 'gsap';
import { useGL } from '~/composables/useGL';
import { useGalleryStore } from '~/stores/gallery';
import { MediaPlane } from '~/utils/MediaPlane';
import { projects } from '~/content/projects';

const route = useRoute();
const slug = String(route.params.slug);
const project = projects.find((p) => p.slug === slug);
const projectIndex = projects.findIndex((p) => p.slug === slug);

const heroEl = useTemplateRef<HTMLDivElement>('heroEl');
const metaEl = useTemplateRef<HTMLDivElement>('metaEl');
const store = useGalleryStore();
const { $lenis } = useNuxtApp();

const REVEAL_DURATION = 1.2;
const COLLAPSE_DURATION = 1.2;

const reduceMotion = (): boolean =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Direct nav (refresh / share link) lands on this page without a
// click animation, so the carousel store doesn't yet know which slide
// the user opened. Sync activeIndex so the home picks up here on back.
if (projectIndex >= 0) {
  store.activeIndex = projectIndex;
}

onMounted(async () => {
  const el = heroEl.value;
  if (!el) return;

  let plane = store.getPlane(slug);
  // Direct navigation fallback: no plane in flight — create one bound
  // to the hero rect; the syncToDOM brings it into place instantly.
  if (!plane) {
    if (!project) return;
    plane = new MediaPlane(project.src, el);
    useGL().addPlane(plane);
    store.registerPlane(slug, plane);
    document.body.classList.remove('expansion-alids-init');
    if ($lenis) $lenis.start();
    revealMeta(0);
    return;
  }

  if (reduceMotion()) {
    plane.uniforms.uProgress.value = 0;
    plane.setTarget(el);
    plane.locked = false;
    document.body.classList.remove('expansion-alids-init');
    if ($lenis) $lenis.start();
    revealMeta(0);
    return;
  }

  // Manual FLIP: capture current plane rect, compute hero rect target,
  // tween scale/position/uPlaneSize. Because the hero is sized to the
  // image's native 3:2 aspect (vs the slide's portrait crop), the
  // shader uncrops the previously hidden left/right strips smoothly.
  plane.locked = true;
  const fromX = plane.mesh.position.x;
  const fromY = plane.mesh.position.y;
  const fromW = plane.mesh.scale.x;
  const fromH = plane.mesh.scale.y;

  const r = el.getBoundingClientRect();
  const w = window.innerWidth;
  const h = window.innerHeight;
  const toX = r.left + r.width / 2 - w / 2;
  const toY = -(r.top + r.height / 2) + h / 2;

  const tl = gsap.timeline({
    onComplete() {
      if (!plane) return;
      plane.setTarget(el);
      plane.locked = false;
      plane.uniforms.uProgress.value = 0;
      document.body.classList.remove('expansion-alids-init');
      if ($lenis) $lenis.start();
    },
  });
  tl.fromTo(
    plane.mesh.position,
    { x: fromX, y: fromY },
    { x: toX, y: toY, duration: REVEAL_DURATION, ease: 'power3.inOut' },
    0
  );
  tl.fromTo(
    plane.mesh.scale,
    { x: fromW, y: fromH },
    { x: r.width, y: r.height, duration: REVEAL_DURATION, ease: 'power3.inOut' },
    0
  );
  tl.fromTo(
    plane.uniforms.uPlaneSize.value,
    { x: fromW, y: fromH },
    { x: r.width, y: r.height, duration: REVEAL_DURATION, ease: 'power3.inOut' },
    0
  );
  tl.to(plane.uniforms.uProgress, { value: 0, duration: 0.6, ease: 'power3.out' }, 0);
  revealMeta(0.6);
});

let collapsing = false;

const onBack = (e: Event): void => {
  e.preventDefault();
  if (collapsing) return;
  collapsing = true;
  collapseAndGoBack();
};

// Reverse of expandActive + FLIP arrival: shrink the active plane back
// to its carousel slide rect, simultaneously open the side planes
// (uClip 1 → 0), and fade out the detail metadata + back link. After
// the timeline finishes we navigate home — the carousel resumes with
// the active plane already exactly at its slide rect, so there is no
// snap on re-mount.
const collapseAndGoBack = (): void => {
  const plane = store.getPlane(slug);

  if (reduceMotion() || !plane) {
    void navigateTo('/');
    return;
  }

  if ($lenis) $lenis.stop();

  gsap.killTweensOf(plane.mesh.position);
  gsap.killTweensOf(plane.mesh.scale);
  gsap.killTweensOf(plane.uniforms.uPlaneSize.value);
  gsap.killTweensOf(plane.uniforms.uProgress);

  plane.locked = true;
  plane.setTarget(null);

  const sw = window.innerWidth * 0.32;
  const sh = window.innerHeight * 0.7;

  const tl = gsap.timeline({
    onComplete() {
      void navigateTo('/');
    },
  });

  tl.to(
    plane.mesh.position,
    { x: 0, y: 0, duration: COLLAPSE_DURATION, ease: 'power3.inOut' },
    0
  );
  tl.to(
    plane.mesh.scale,
    { x: sw, y: sh, duration: COLLAPSE_DURATION, ease: 'power3.inOut' },
    0
  );
  tl.to(
    plane.uniforms.uPlaneSize.value,
    { x: sw, y: sh, duration: COLLAPSE_DURATION, ease: 'power3.inOut' },
    0
  );

  projects.forEach((p, i) => {
    if (i === store.activeIndex) return;
    const sp = store.getPlane(p.slug);
    if (!sp) return;
    tl.to(
      sp.uniforms.uClip,
      { value: 0, duration: COLLAPSE_DURATION, ease: 'power2.inOut' },
      0
    );
  });

  tl.to(
    ['.detail__meta', '.back'],
    { opacity: 0, duration: 0.6, ease: 'power3.in' },
    0.2
  );
};

onBeforeUnmount(() => {
  // Hand the plane back to the carousel: kill any in-flight tweens,
  // clear DOM target, and reset zoom/clip so the gallery's tick can
  // re-take ownership cleanly.
  const plane = store.getPlane(slug);
  if (plane) {
    gsap.killTweensOf(plane.mesh.position);
    gsap.killTweensOf(plane.mesh.scale);
    gsap.killTweensOf(plane.uniforms.uPlaneSize.value);
    gsap.killTweensOf(plane.uniforms.uProgress);
    plane.locked = false;
    plane.setTarget(null);
    plane.uniforms.uProgress.value = 0;
  }
  document.body.classList.remove('expansion-alids-init');
});

const revealMeta = (delay: number): void => {
  if (!metaEl.value) return;
  const rows = metaEl.value.querySelectorAll<HTMLElement>('[data-row]');
  if (reduceMotion()) {
    rows.forEach((r) => {
      r.style.opacity = '1';
      r.style.transform = 'translateY(0)';
    });
    return;
  }
  gsap.fromTo(
    rows,
    { y: 30, opacity: 0 },
    {
      y: 0,
      opacity: 1,
      duration: 0.6,
      ease: 'power3.out',
      stagger: 0.04,
      delay,
    }
  );
};
</script>

<template>
  <article class="detail">
    <a
      href="/"
      class="back"
      aria-label="Back to gallery"
      :aria-disabled="collapsing"
      @click="onBack"
    >← Back</a>
    <section class="detail__viewport">
      <div ref="heroEl" class="project__hero" />
    </section>
    <section ref="metaEl" class="detail__meta">
      <h1 data-row>{{ project?.title ?? slug }}</h1>
      <div class="rows">
        <div data-row class="row"><span>Place</span><span>{{ project?.place ?? '—' }}</span></div>
        <div data-row class="row"><span>Type</span><span>{{ project?.type ?? '—' }}</span></div>
        <div data-row class="row"><span>Category</span><span>{{ project?.category ?? '—' }}</span></div>
        <div data-row class="row"><span>Year</span><span>{{ project?.year ?? '—' }}</span></div>
      </div>
      <p data-row class="desc">
        Detail copy placeholder for {{ project?.title }}. Replace with project notes,
        process, materials, credits — the WebGL plane stays anchored to the hero above
        as you scroll through the page.
      </p>
    </section>
  </article>
</template>

<style scoped>
.detail {
  min-height: 100vh;
}
.back {
  position: fixed;
  top: 24px;
  left: 32px;
  z-index: 5;
  color: #0b0b0b;
  text-decoration: none;
  font-size: 11px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  opacity: 0.7;
  transition: opacity 0.2s ease;
}
.back:hover,
.back:focus-visible {
  opacity: 1;
}

/* The viewport section reserves the same first-screen footprint the
   gallery occupied — so the hero rect lands on top of where the
   active slide was on the home. */
.detail__viewport {
  position: relative;
  width: 100vw;
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
}
.project__hero {
  /* Sized to the image's native 3:2 landscape aspect — bigger than
     the carousel slide, so the FLIP reveals the horizontal strips
     the cover-fit was cropping off in the gallery. */
  height: 80vh;
  aspect-ratio: 3 / 2;
  max-width: 90vw;
}

.detail__meta {
  padding: 12vh 8vw 30vh;
  max-width: 1200px;
  margin: 0 auto;
}
.detail__meta h1 {
  font-size: clamp(40px, 6vw, 96px);
  font-weight: 400;
  letter-spacing: -0.02em;
  line-height: 1.05;
  margin: 0 0 6vh;
  text-transform: capitalize;
}
.rows {
  display: grid;
  grid-template-columns: 1fr;
  gap: 14px;
  border-top: 1px solid rgba(0, 0, 0, 0.1);
  padding-top: 24px;
  margin-bottom: 6vh;
  max-width: 520px;
}
.row {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
  letter-spacing: 0.04em;
}
.row > span:first-child {
  text-transform: uppercase;
  opacity: 0.5;
  letter-spacing: 0.12em;
  font-size: 11px;
}
.desc {
  font-size: 16px;
  line-height: 1.6;
  max-width: 56ch;
  opacity: 0.8;
}
[data-row] {
  will-change: transform, opacity;
}
</style>
