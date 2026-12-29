import { gsap } from "./gsap";

const PREVIEW_SELECTOR = "[data-work-preview]";

type PreviewRow = HTMLElement & {
  dataset: {
    previewSrc?: string;
    previewPos?: string;
    previewFit?: string;
    previewId?: string;
  };
};

/**
 * A single floating preview card for work index rows on the home page and
 * the /work explorer. Readers on coarse pointers keep the plain list.
 */
export function initWorkPreview() {
  if (document.querySelector(".work-preview")) return;
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) return;

  const card = document.createElement("div");
  card.className = "work-preview";
  card.setAttribute("aria-hidden", "true");

  const imgA = document.createElement("img");
  const imgB = document.createElement("img");
  for (const img of [imgA, imgB]) {
    img.className = "work-preview__img";
    img.alt = "";
    img.decoding = "async";
    card.append(img);
  }
  document.body.appendChild(card);

  let active = imgA;
  let currentId = "";
  let visible = false;

  const duration = reduce ? 0 : 0.38;
  const xTo = gsap.quickTo(card, "x", { duration, ease: "power3.out" });
  const yTo = gsap.quickTo(card, "y", { duration, ease: "power3.out" });

  function place(event: PointerEvent, snap = false) {
    const rect = card.getBoundingClientRect();
    const width = rect.width || 280;
    const height = rect.height || 210;
    const pad = 16;
    let x = event.clientX + 80;
    if (x + width > window.innerWidth - pad) x = event.clientX - width - 80;
    x = Math.max(pad, Math.min(x, window.innerWidth - width - pad));
    let y = event.clientY - height / 2;
    y = Math.max(pad, Math.min(y, window.innerHeight - height - pad));
    if (snap) {
      gsap.set(card, { x, y });
    } else {
      xTo(x);
      yTo(y);
    }
  }

  function setImage(row: PreviewRow) {
    const src = row.dataset.previewSrc;
    if (!src) return;
    const id = row.dataset.previewId || src;
    if (id === currentId) return;
    currentId = id;

    const next = active === imgA ? imgB : imgA;
    next.style.objectPosition = row.dataset.previewPos || "50% 50%";
    next.style.objectFit = row.dataset.previewFit === "contain" ? "contain" : "cover";
    next.src = src;

    const swap = () => {
      if (currentId !== id) return;
      gsap.to(next, { opacity: 1, duration: reduce ? 0 : 0.3, ease: "power2.out" });
      gsap.to(active, { opacity: 0, duration: reduce ? 0 : 0.2, ease: "power2.out" });
      active = next;
    };
    if (next.complete && next.naturalWidth > 0) swap();
    else next.addEventListener("load", swap, { once: true });
  }

  function show(row: PreviewRow, event: PointerEvent) {
    setImage(row);
    if (!visible) {
      visible = true;
      place(event, true);
      if (reduce) {
        gsap.set(card, { visibility: "visible", opacity: 1, scale: 1 });
      } else {
        gsap.set(card, { visibility: "visible" });
        gsap.fromTo(
          card,
          { opacity: 0, scale: 0.92 },
          { opacity: 1, scale: 1, duration: 0.35, ease: "power3.out", overwrite: "auto" },
        );
      }
    } else {
      place(event);
    }
  }

  function hide() {
    if (!visible) return;
    visible = false;
    currentId = "";
    gsap.to(card, {
      opacity: 0,
      scale: reduce ? 1 : 0.96,
      duration: reduce ? 0 : 0.22,
      ease: "power2.out",
      overwrite: "auto",
      onComplete: () => {
        if (!visible) gsap.set(card, { visibility: "hidden" });
      },
    });
  }

  const onPointerOver = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    const target = event.target as Element | null;
    const row = target?.closest<PreviewRow>(PREVIEW_SELECTOR);
    if (row && row.dataset.previewSrc) show(row, event);
    else if (!row) hide();
  };

  const onPointerMove = (event: PointerEvent) => {
    if (!visible || event.pointerType === "touch") return;
    const target = event.target as Element | null;
    const row = target?.closest<PreviewRow>(PREVIEW_SELECTOR);
    if (!row) return;
    place(event);
  };

  document.addEventListener("pointerover", onPointerOver);
  document.addEventListener("pointermove", onPointerMove, { passive: true });
  document.documentElement.addEventListener("pointerleave", hide);
  window.addEventListener("blur", hide);
  window.addEventListener("scroll", hide, { passive: true });
}
