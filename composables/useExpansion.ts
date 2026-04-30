import { gsap } from 'gsap';
import { navigateTo, useNuxtApp } from '#app';
import { useGalleryStore } from '~/stores/gallery';
import { projects } from '~/content/projects';

const EXPAND_DURATION = 1.0;
const NAVIGATE_AT = 0.65;
const HTML_SELECTORS = [
  '.gallery__progress',
  '.gallery__card__title',
  '.gallery__hint',
  '.header',
  '.home__projects .footer-meta',
];

const reduceMotion = (): boolean =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let inFlight = false;

export function useExpansion() {
  const store = useGalleryStore();
  const { $lenis } = useNuxtApp();

  // `lockCarousel` should freeze the carousel ticker so GSAP can
  // mutate plane.position/scale without the per-frame lerp fighting.
  const expandActive = (lockCarousel: () => void): void => {
    if (inFlight) return;

    const idx = store.activeIndex;
    const project = projects[idx];
    if (!project) return;
    const activePlane = store.getPlane(project.slug);
    if (!activePlane) return;

    if (reduceMotion()) {
      void navigateTo(`/projects/${project.slug}`);
      return;
    }

    inFlight = true;
    document.body.classList.add('expansion-alids-init');
    lockCarousel();
    if ($lenis) $lenis.stop();

    let navigated = false;
    const tl = gsap.timeline({
      onUpdate() {
        if (!navigated && tl.progress() >= NAVIGATE_AT) {
          navigated = true;
          void navigateTo(`/projects/${project.slug}`);
        }
      },
      onComplete() {
        inFlight = false;
      },
    });

    // Side planes: vertical shutter close — top and bottom edges meet
    // at the center. No fade, no shrink. Smooth ease-in-out so the
    // shutter eases off both ends.
    projects.forEach((p, i) => {
      if (i === idx) return;
      const plane = store.getPlane(p.slug);
      if (!plane) return;
      tl.to(
        plane.uniforms.uClip,
        { value: 1, duration: EXPAND_DURATION, ease: 'power2.inOut' },
        0
      );
    });

    tl.to(
      activePlane.uniforms.uProgress,
      { value: 1, duration: EXPAND_DURATION, ease: 'expo.inOut' },
      0
    );

    // Surrounding HTML — gsap silently skips selectors with no matches.
    tl.to(
      HTML_SELECTORS,
      { opacity: 0, duration: 0.6, ease: 'expo.inOut' },
      0
    );
  };

  return { expandActive };
}
