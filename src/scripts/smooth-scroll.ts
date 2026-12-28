import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { gsap, ScrollTrigger } from "./gsap";

/**
 * Lenis smooth scroll driven by GSAP's ticker so ScrollTrigger stays in sync.
 * Only runs when motion is allowed; teardown restores native scrolling.
 */
let lenis: Lenis | undefined;

export function initSmoothScroll() {
  if (lenis) return lenis;

  const isFinePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const isWideViewport = window.innerWidth >= 768;

  if (!isFinePointer && !isWideViewport) {
    // No Lenis on coarse touch devices; use native scroll
    return undefined;
  }

  lenis = new Lenis({
    duration: 1.1,
    easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    touchMultiplier: 1.4,
    anchors: true,
  });

  lenis.on("scroll", ScrollTrigger.update);

  const raf = (time: number) => {
    lenis?.raf(time * 1000);
  };
  gsap.ticker.add(raf);
  gsap.ticker.lagSmoothing(0);

  return lenis;
}

export function destroySmoothScroll() {
  if (!lenis) return;
  lenis.destroy();
  lenis = undefined;
}

export function getSmoothScroll() {
  return lenis;
}
