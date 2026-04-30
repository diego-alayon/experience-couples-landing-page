import { gsap } from 'gsap';
import { Flip } from 'gsap/Flip';

// Registers the Flip plugin so `gsap.from(Flip.getState(...))` is
// available app-wide for the click-to-open transition (Step 4).
export default defineNuxtPlugin(() => {
  gsap.registerPlugin(Flip);
});
