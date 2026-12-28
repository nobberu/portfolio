import { gsap } from "./gsap";
import { getSmoothScroll } from "./smooth-scroll";

/**
 * Pointer-driven GSAP work: magnetic buttons, headline drift, work-band
 * image parallax, and a scroll-velocity skew on band titles. Everything is
 * guarded to fine pointers and is removed on teardown.
 */
export function initPointer() {
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (!finePointer) return;

  const cleanups: Array<() => void> = [];

  /* --- Magnetic primary buttons ------------------------------------- */
  document.querySelectorAll<HTMLElement>("[data-magnetic]").forEach((el) => {
    const strength = Number(el.dataset.magnetic) || 0.32;
    const radius = 72;
    const moveX = gsap.quickTo(el, "x", { duration: 0.5, ease: "power3.out" });
    const moveY = gsap.quickTo(el, "y", { duration: 0.5, ease: "power3.out" });

    const onMove = (event: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = event.clientX - cx;
      const dy = event.clientY - cy;
      const inside =
        Math.abs(dx) < rect.width / 2 + radius && Math.abs(dy) < rect.height / 2 + radius;
      if (inside) {
        moveX(dx * strength);
        moveY(dy * strength);
      } else {
        moveX(0);
        moveY(0);
      }
    };

    const onLeave = () => {
      moveX(0);
      moveY(0);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    el.addEventListener("pointerleave", onLeave);
    cleanups.push(() => {
      window.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      gsap.set(el, { x: 0, y: 0 });
    });
  });

  /* --- Hero headline drifts a few pixels with the pointer ----------- */
  const heroTitle = document.querySelector<HTMLElement>(".hero__title");
  if (heroTitle) {
    const driftX = gsap.quickTo(heroTitle, "x", { duration: 1.2, ease: "power2.out" });
    const driftY = gsap.quickTo(heroTitle, "y", { duration: 1.2, ease: "power2.out" });

    const onMove = (event: PointerEvent) => {
      const nx = event.clientX / window.innerWidth - 0.5;
      const ny = event.clientY / window.innerHeight - 0.5;
      driftX(nx * 14);
      driftY(ny * 8);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    cleanups.push(() => {
      window.removeEventListener("pointermove", onMove);
      gsap.set(heroTitle, { x: 0, y: 0 });
    });
  }

  /* --- Work band images: parallax against scroll + lean toward cursor - */
  document.querySelectorAll<HTMLElement>(".work-band").forEach((band) => {
    const image = band.querySelector<HTMLImageElement>(".work-band__media img");
    if (!image) return;

    gsap.fromTo(
      image,
      { yPercent: -4 },
      {
        yPercent: 4,
        ease: "none",
        scrollTrigger: {
          trigger: band,
          start: "top bottom",
          end: "bottom top",
          scrub: 0.6,
        },
      },
    );

    const leanX = gsap.quickTo(image, "xPercent", { duration: 0.9, ease: "power3.out" });
    const onMove = (event: PointerEvent) => {
      const rect = band.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > window.innerHeight) return;
      const nx = event.clientX / window.innerWidth - 0.5;
      leanX(nx * -2.4);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    cleanups.push(() => {
      window.removeEventListener("pointermove", onMove);
      leanX(0);
    });
  });

  /* --- Scroll velocity skews the band titles, clamped, resets to 0 --- */
  const titles = gsap.utils.toArray<HTMLElement>(".work-band__title");
  if (titles.length) {
    const setSkew = gsap.quickTo(titles, "skewY", { duration: 0.55, ease: "power3.out" });
    const clamp = gsap.utils.clamp(-4, 4);

    const onScroll = (velocity: number) => {
      setSkew(clamp(velocity * 0.06));
    };

    const lenis = getSmoothScroll();
    if (lenis) {
      lenis.on("scroll", onScroll);
      cleanups.push(() => lenis?.off("scroll", onScroll));
    } else {
      let lastY = window.scrollY;
      const onNativeScroll = () => {
        const nextY = window.scrollY;
        onScroll((nextY - lastY) * 3.2);
        lastY = nextY;
      };
      window.addEventListener("scroll", onNativeScroll, { passive: true });
      cleanups.push(() => window.removeEventListener("scroll", onNativeScroll));
    }

    cleanups.push(() => setSkew(0));
  }

  return () => {
    cleanups.forEach((fn) => fn());
  };
}
