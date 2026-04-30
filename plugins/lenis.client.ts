import Lenis from 'lenis';
import { gsap } from 'gsap';

// Single Lenis instance for the app, driven by gsap.ticker so scroll
// updates land on the same frame as plane sync and tweens. Disabled
// entirely under prefers-reduced-motion.
export default defineNuxtPlugin<{ lenis: Lenis | null }>(() => {
  const reduce =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let lenis: Lenis | null = null;
  if (!reduce) {
    lenis = new Lenis({
      duration: 1.1,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    });
    const lenisRef = lenis;
    const raf = (time: number): void => {
      lenisRef.raf(time * 1000);
    };
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
  }

  return { provide: { lenis } };
});
