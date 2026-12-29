import { gsap, ScrollTrigger } from "./gsap";
import { initSmoothScroll, destroySmoothScroll } from "./smooth-scroll";
import { initPointer } from "./pointer";

const MOTION_CLASS = "motion";
const root = document.documentElement;
const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

/* Editorial spring ease — mirrors the CSS --ease token so GSAP motion
   and CSS hover transitions feel like one continuous, restrained system. */
const SPRING = "cubic-bezier(0.16, 1, 0.3, 1)";

let initialized = false;
let motionContext: gsap.Context | undefined;
let teardownPointer: (() => void) | undefined;

/**
 * Quiet, restrained scroll reveals for elements marked `.reveal`.
 * The static HTML is fully visible; only once this module runs does GSAP
 * establish the starting state. Anything already in or above the viewport
 * is shown immediately so deep links never leave content hidden.
 */
function initReveals() {
  if (reduceQuery.matches) {
    // Immediately show all reveal elements without animation
    const elements = gsap.utils.toArray<HTMLElement>(".reveal");
    elements.forEach(el => {
      el.style.transition = 'none';
      el.style.opacity = '1';
      el.style.transform = 'none';
    });
    return;
  }

  const elements = gsap.utils.toArray<HTMLElement>(".reveal");
  const viewport = window.innerHeight;
  const immediate: HTMLElement[] = [];
  const deferred: HTMLElement[] = [];

  elements.forEach((element) => {
    const rect = element.getBoundingClientRect();
    if (rect.top < viewport * 0.9) immediate.push(element);
    else deferred.push(element);
  });

  if (immediate.length) {
    gsap.set(immediate, { opacity: 0, y: 22 });
    gsap.to(immediate, {
      opacity: 1,
      y: 0,
      duration: 0.9,
      ease: SPRING,
      stagger: 0.08,
      clearProps: "transform",
    });
  }

  if (deferred.length) {
    gsap.set(deferred, { opacity: 0, y: 24 });
    ScrollTrigger.batch(deferred, {
      start: "top 88%",
      once: true,
      batchMax: 6,
      interval: 0.12,
      onEnter: (batch) => {
        gsap.to(batch, {
          opacity: 1,
          y: 0,
          duration: 0.9,
          ease: SPRING,
          stagger: 0.08,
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
 * The hero settles once on arrival: the masthead and headline rise through
 * their masks, then the copy and page contents follow.
 */
function initHero() {
  const hero = document.querySelector<HTMLElement>(".hero");
  if (!hero) return;

  const top = hero.querySelector<HTMLElement>(".hero__masthead");
  const lines = hero.querySelectorAll<HTMLElement>(".hero__line-inner");
  const copy = hero.querySelector<HTMLElement>(".hero__copy");
  const index = hero.querySelector<HTMLElement>(".hero__index");

  const timeline = gsap.timeline({
    defaults: { ease: SPRING },
    delay: 0.08,
  });

  if (top) {
    timeline.fromTo(top, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.65 }, 0);
  }

  if (lines.length) {
    timeline.fromTo(
      lines,
      { yPercent: 112, opacity: 0 },
      { yPercent: 0, opacity: 1, duration: 1.05, stagger: 0.1, ease: SPRING },
      0.06,
    );
  }

  if (copy) {
    timeline.fromTo(copy, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.8 }, 0.42);
  }

  if (index) {
    timeline.fromTo(index, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.85 }, 0.5);
  }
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
  initSmoothScroll();
  motionContext = gsap.context(() => {
    initReveals();
    initHero();
    initCaseMotion();
    teardownPointer = initPointer();
  }, document.body);
}

function teardown() {
  initialized = false;
  root.classList.remove(MOTION_CLASS);
  teardownPointer?.();
  teardownPointer = undefined;
  motionContext?.revert();
  motionContext = undefined;
  destroySmoothScroll();
  ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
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
