import { gsap, ScrollTrigger } from "./gsap";

const MOTION_CLASS = "motion";
const root = document.documentElement;
const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

let initialized = false;
let revealContext: gsap.Context | undefined;

/**
 * Quiet, restrained entrance for elements marked `.reveal`.
 * The static HTML is fully visible; only once this module runs does GSAP
 * establish the starting state. Anything already in or above the viewport
 * is shown immediately so deep links never leave content hidden.
 */
function initReveals() {
  revealContext = gsap.context(() => {
    const elements = gsap.utils.toArray<HTMLElement>(".reveal");
    if (!elements.length) return;

    const viewport = window.innerHeight;
    const immediate: HTMLElement[] = [];
    const deferred: HTMLElement[] = [];

    elements.forEach((element) => {
      const rect = element.getBoundingClientRect();
      if (rect.top < viewport * 0.9) immediate.push(element);
      else deferred.push(element);
    });

    if (immediate.length) {
      gsap.set(immediate, { opacity: 0, y: 26 });
      gsap.to(immediate, {
        opacity: 1,
        y: 0,
        duration: 0.85,
        ease: "power3.out",
        stagger: 0.07,
        clearProps: "transform",
      });
    }

    if (deferred.length) {
      gsap.set(deferred, { opacity: 0, y: 28 });
      ScrollTrigger.batch(deferred, {
        start: "top 88%",
        once: true,
        batchMax: 6,
        interval: 0.12,
        onEnter: (batch) => {
          gsap.to(batch, {
            opacity: 1,
            y: 0,
            duration: 0.85,
            ease: "power3.out",
            stagger: 0.075,
            overwrite: true,
            onComplete: () => {
              gsap.set(batch, { clearProps: "transform" });
            },
          });
        },
      });
    }
  }, document.body);
}

function init() {
  if (initialized || reduceQuery.matches) {
    root.classList.remove(MOTION_CLASS);
    return;
  }

  initialized = true;
  root.classList.add(MOTION_CLASS);
  initReveals();
}

function teardown() {
  initialized = false;
  root.classList.remove(MOTION_CLASS);
  revealContext?.revert();
  revealContext = undefined;
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init, { once: true });
} else {
  init();
}

reduceQuery.addEventListener?.("change", (event) => {
  if (event.matches) teardown();
  else init();
});
