import { gsap, ScrollTrigger } from "./gsap";

const MOTION_CLASS = "motion";
const root = document.documentElement;
const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

let initialized = false;
let motionContext: gsap.Context | undefined;

/**
 * Quiet, restrained scroll reveals for elements marked `.reveal`.
 * The static HTML is fully visible; only once this module runs does GSAP
 * establish the starting state. Anything already in or above the viewport
 * is shown immediately so deep links never leave content hidden.
 */
function initReveals() {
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
}

/**
 * The hero settles once on arrival: the headline rises through its mask,
 * then the three throughline notes land in their resting cards.
 */
function initHero() {
  const hero = document.querySelector<HTMLElement>(".hero");
  if (!hero) return;

  const top = hero.querySelector<HTMLElement>(".hero__top");
  const lines = hero.querySelectorAll<HTMLElement>(".hero__line-inner");
  const copy = hero.querySelector<HTMLElement>(".hero__copy");
  const live = hero.querySelector<HTMLElement>(".deck-card--live");
  const build = hero.querySelector<HTMLElement>(".deck-card--build");
  const notes = hero.querySelector<HTMLElement>(".deck-card--notes");

  const timeline = gsap.timeline({
    defaults: { ease: "power3.out" },
    delay: 0.08,
  });

  if (top) {
    timeline.fromTo(top, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.65 }, 0);
  }

  if (lines.length) {
    timeline.fromTo(
      lines,
      { yPercent: 112, opacity: 0 },
      { yPercent: 0, opacity: 1, duration: 1.05, stagger: 0.1, ease: "expo.out" },
      0.06,
    );
  }

  if (copy) {
    timeline.fromTo(copy, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.8 }, 0.42);
  }

  const cards = [
    { element: live, rotation: 3.4, x: 18, y: -14, startRotation: 9, at: 0.46 },
    { element: build, rotation: -2.6, x: 14, y: 16, startRotation: 4, at: 0.56 },
    { element: notes, rotation: -1.4, x: -18, y: 18, startRotation: -6, at: 0.66 },
  ];

  cards.forEach(({ element, rotation, x, y, startRotation, at }) => {
    if (!element) return;
    timeline.fromTo(
      element,
      { opacity: 0, x, y, rotation: startRotation },
      { opacity: 1, x: 0, y: 0, rotation, duration: 0.9, ease: "power3.out" },
      at,
    );
  });
}

/**
 * Case studies open on the title and settle their cover and gallery frames
 * as they scroll into view. Hover and focus states stay in CSS.
 */
function initCaseMotion() {
  const study = document.querySelector<HTMLElement>(".case");
  if (!study) return;

  const timeline = gsap.timeline({ defaults: { ease: "power3.out" }, delay: 0.05 });
  const back = study.querySelector<HTMLElement>(".case__back");
  const label = study.querySelector<HTMLElement>(".case__label");
  const title = study.querySelector<HTMLElement>(".case__title");
  const deck = study.querySelector<HTMLElement>(".case__deck");
  const meta = gsap.utils.toArray<HTMLElement>(".case__meta-item", study);

  if (back) {
    timeline.fromTo(back, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.5 }, 0);
  }
  if (label) {
    timeline.fromTo(label, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.6 }, 0.06);
  }
  if (title) {
    timeline.fromTo(
      title,
      { opacity: 0, y: 38 },
      { opacity: 1, y: 0, duration: 1, ease: "expo.out" },
      0.1,
    );
  }
  if (deck) {
    timeline.fromTo(deck, { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: 0.8 }, 0.26);
  }
  if (meta.length) {
    timeline.fromTo(
      meta,
      { opacity: 0, y: 14 },
      { opacity: 1, y: 0, duration: 0.65, stagger: 0.055 },
      0.38,
    );
  }

  const frames = study.querySelectorAll<HTMLElement>(".case__cover-frame, .case__gallery-frame");
  frames.forEach((frame) => {
    const image = frame.querySelector<HTMLImageElement>("img");
    if (!image) return;
    gsap.fromTo(
      image,
      { scale: 1.055 },
      {
        scale: 1,
        ease: "power2.out",
        scrollTrigger: {
          trigger: frame,
          start: "top 92%",
          end: "bottom 38%",
          scrub: 0.5,
        },
      },
    );
  });
}

function init() {
  if (initialized || reduceQuery.matches) {
    root.classList.remove(MOTION_CLASS);
    return;
  }

  initialized = true;
  root.classList.add(MOTION_CLASS);
  motionContext = gsap.context(() => {
    initReveals();
    initHero();
    initCaseMotion();
  }, document.body);
}

function teardown() {
  initialized = false;
  root.classList.remove(MOTION_CLASS);
  motionContext?.revert();
  motionContext = undefined;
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
