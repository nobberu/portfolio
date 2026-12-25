<script lang="ts">
  import { onMount } from "svelte";
  import { gsap } from "../scripts/gsap";

  let dot: HTMLElement | undefined = $state();
  let pill: HTMLElement | undefined = $state();
  let shadowEl: HTMLElement | undefined = $state();
  let glassEl: HTMLElement | undefined = $state();
  let bezelEl: SVGSVGElement | undefined = $state();
  let lensMap: SVGImageElement | undefined = $state();
  let magMap: SVGImageElement | undefined = $state();

  let targetX = 0;
  let targetY = 0;
  let currentX = 0;
  let currentY = 0;
  let reduced = false;
  let appear = 0;
  let hovered = $state(false);
  let active = $state(false);

  // The lens lives in a 180x120 wrapper so the backdrop filter has 30px of
  // backdrop around the visible 120x60 capsule for the rim to refract.
  const LENS_W = 180;
  const LENS_H = 120;
  const RADIUS = 30;
  const SEGMENT_START = 60;
  const SEGMENT_END = 120;
  const BEZEL = 15;
  const MAX_SHIFT = 26;
  const MAGNIFY = 1.12;
  const MAG_SHIFT = 14;

  /**
   * Builds the rim-only displacement map. The interior is neutral (0.5), and
   * over the last BEZEL pixels the shift ramps up sharply toward the rim with
   * inverted normals: rim pixels sample inward toward the capsule center, so
   * the backdrop bends outward toward the edge. R encodes horizontal shift,
   * G vertical shift.
   */
  function buildLensMap() {
    const canvas = document.createElement("canvas");
    canvas.width = LENS_W;
    canvas.height = LENS_H;
    const context = canvas.getContext("2d");
    if (!context) return "";

    const image = context.createImageData(LENS_W, LENS_H);
    const data = image.data;
    const halfHeight = LENS_H / 2;

    for (let py = 0; py < LENS_H; py++) {
      for (let px = 0; px < LENS_W; px++) {
        const x = px + 0.5;
        const y = py + 0.5;
        const nearestX = Math.min(Math.max(x, SEGMENT_START), SEGMENT_END);
        const dx = x - nearestX;
        const dy = y - halfHeight;
        const distance = Math.hypot(dx, dy);
        const depth = RADIUS - distance;

        let nx = 0;
        let ny = 0;
        if (distance > 1e-6) {
          nx = dx / distance;
          ny = dy / distance;
        }

        const falloff = Math.min(Math.max(1 - depth / BEZEL, 0), 1);
        const shift = MAX_SHIFT * falloff * falloff;

        // Flip the radial normal so the displacement samples inward and the
        // refraction pushes the backdrop outward at the rim.
        const inwardX = -nx;
        const inwardY = -ny;
        const index = (py * LENS_W + px) * 4;
        data[index] = Math.round((0.5 + (shift * inwardX) / (2 * MAX_SHIFT)) * 255);
        data[index + 1] = Math.round((0.5 + (shift * inwardY) / (2 * MAX_SHIFT)) * 255);
        data[index + 2] = 128;
        data[index + 3] = 255;
      }
    }

    context.putImageData(image, 0, 0);
    return canvas.toDataURL("image/png");
  }

  /**
   * Builds a uniform magnification map for the interior. Every pixel samples
   * closer to the capsule center by (1 - 1 / MAGNIFY), so the backdrop is
   * scaled up evenly around the center before the rim refraction is applied.
   * It is a separate stage so all colour channels magnify equally and the
   * interior stays free of chromatic fringing.
   */
  function buildMagnifyMap() {
    const canvas = document.createElement("canvas");
    canvas.width = LENS_W;
    canvas.height = LENS_H;
    const context = canvas.getContext("2d");
    if (!context) return "";

    const image = context.createImageData(LENS_W, LENS_H);
    const data = image.data;
    const centerX = LENS_W / 2;
    const centerY = LENS_H / 2;
    const factor = 1 - 1 / MAGNIFY;

    for (let py = 0; py < LENS_H; py++) {
      for (let px = 0; px < LENS_W; px++) {
        const x = px + 0.5;
        const y = py + 0.5;
        const dx = -(x - centerX) * factor;
        const dy = -(y - centerY) * factor;
        const index = (py * LENS_W + px) * 4;
        data[index] = Math.round((0.5 + dx / (2 * MAG_SHIFT)) * 255);
        data[index + 1] = Math.round((0.5 + dy / (2 * MAG_SHIFT)) * 255);
        data[index + 2] = 128;
        data[index + 3] = 255;
      }
    }

    context.putImageData(image, 0, 0);
    return canvas.toDataURL("image/png");
  }

  onMount(() => {
    reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (lensMap) {
      lensMap.setAttribute("href", buildLensMap());
    }
    if (magMap) {
      magMap.setAttribute("href", buildMagnifyMap());
    }

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      targetX = event.clientX;
      targetY = event.clientY;
      if (!active) {
        active = true;
        currentX = targetX;
        currentY = targetY;
      }
      const target = event.target as HTMLElement | null;
      hovered = !!(target && target.closest && target.closest('a, button, [role="button"]'));
    };

    window.addEventListener("pointermove", onMove);

    const update = () => {
      if (reduced) {
        currentX = targetX;
        currentY = targetY;
      } else {
        currentX += (targetX - currentX) * 0.18;
        currentY += (targetY - currentY) * 0.18;
      }
      const targetAppear = hovered ? 1 : 0;
      if (reduced) {
        appear = targetAppear;
      } else {
        appear += (targetAppear - appear) * 0.1;
        if (Math.abs(targetAppear - appear) < 0.001) appear = targetAppear;
      }
      if (dot) {
        const dx = -(dot.offsetWidth / 2);
        const dy = -(dot.offsetHeight / 2);
        gsap.set(dot, { transform: `translate3d(${currentX + dx}px, ${currentY + dy}px, 0)` });
      }
      if (pill) {
        const dx = -(pill.offsetWidth / 2);
        const dy = -(pill.offsetHeight / 2);
        // Only translate the wrapper. Transform/opacity live on each lens
        // layer so the backdrop-filtered glass scales itself (Chromium does
        // not reliably scale a backdrop-filter along with an ancestor).
        gsap.set(pill, {
          transform: `translate3d(${currentX + dx}px, ${currentY + dy}px, 0)`,
          visibility: appear > 0.002 ? "visible" : "hidden",
        });
      }
      const lensScale = 0.12 + 0.88 * appear;
      // Write the layer transforms/styles directly: GSAP can skip a
      // jump from scale(0.12) to scale(1) in one tick, and the animated
      // values must stay in lockstep for shadow, glass and bezel.
      if (shadowEl) {
        shadowEl.style.transform = `translateY(4px) scale(${lensScale})`;
        shadowEl.style.opacity = `${appear}`;
      }
      if (glassEl) {
        glassEl.style.transform = `scale(${lensScale})`;
        glassEl.style.opacity = `${appear}`;
      }
      if (bezelEl) {
        bezelEl.style.transform = `scale(${lensScale})`;
        bezelEl.style.opacity = `${appear}`;
      }
    };

    gsap.ticker.add(update);
    return () => {
      window.removeEventListener("pointermove", onMove);
      gsap.ticker.remove(update);
    };
  });
</script>

<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <defs>
    <filter
      id="cursor-liquid-glass"
      x="0"
      y="0"
      width="180"
      height="120"
      filterUnits="userSpaceOnUse"
      primitiveUnits="userSpaceOnUse"
      color-interpolation-filters="sRGB"
    >
      <feImage
        bind:this={magMap}
        x="0"
        y="0"
        width="180"
        height="120"
        preserveAspectRatio="none"
        result="magnify-map"
      />
      <feDisplacementMap
        in="SourceGraphic"
        in2="magnify-map"
        scale="28"
        xChannelSelector="R"
        yChannelSelector="G"
        result="magnified"
      />
      <feImage
        bind:this={lensMap}
        x="0"
        y="0"
        width="180"
        height="120"
        preserveAspectRatio="none"
        result="lens-map"
      />
      <feDisplacementMap
        in="magnified"
        in2="lens-map"
        scale="57"
        xChannelSelector="R"
        yChannelSelector="G"
        result="red-shift"
      />
      <feDisplacementMap
        in="magnified"
        in2="lens-map"
        scale="47"
        xChannelSelector="R"
        yChannelSelector="G"
        result="green-shift"
      />
      <feDisplacementMap
        in="magnified"
        in2="lens-map"
        scale="37"
        xChannelSelector="R"
        yChannelSelector="G"
        result="blue-shift"
      />
      <feColorMatrix
        in="red-shift"
        type="matrix"
        values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
        result="red-channel"
      />
      <feColorMatrix
        in="green-shift"
        type="matrix"
        values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
        result="green-channel"
      />
      <feColorMatrix
        in="blue-shift"
        type="matrix"
        values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
        result="blue-channel"
      />
      <feBlend in="red-channel" in2="green-channel" mode="screen" result="red-green" />
      <feBlend in="red-green" in2="blue-channel" mode="screen" result="rgb-split" />
    </filter>
  </defs>
</svg>

<div class="cursor-dot" bind:this={dot} aria-hidden="true" class:ready={active} class:faded={hovered} data-hovered={hovered}></div>
<div class="cursor-pill" bind:this={pill} aria-hidden="true" data-hovered={hovered}>
  <div class="cursor-pill__lens" aria-hidden="true">
    <div class="cursor-pill__shadow" bind:this={shadowEl}></div>
    <div class="cursor-pill__glass" bind:this={glassEl}></div>
    <svg class="cursor-pill__bezel" bind:this={bezelEl} viewBox="0 0 120 60" aria-hidden="true">
    <defs>
      <linearGradient id="cursor-bezel-sheen" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#ffffff" stop-opacity="0.95" />
        <stop offset="0.25" stop-color="#ffffff" stop-opacity="0.35" />
        <stop offset="0.5" stop-color="#ffffff" stop-opacity="0.06" />
        <stop offset="0.75" stop-color="#ffffff" stop-opacity="0.35" />
        <stop offset="1" stop-color="#ffffff" stop-opacity="0.9" />
      </linearGradient>
    </defs>
    <path
      d="M 30 1 H 90 A 29 29 0 0 1 90 59 H 30 A 29 29 0 0 1 30 1 Z"
      fill="none"
      stroke="rgba(0, 0, 0, 0.11)"
      stroke-width="1"
    />
    <path
      d="M 30 2 H 90 A 28 28 0 0 1 90 58 H 30 A 28 28 0 0 1 30 2 Z"
      fill="none"
        stroke="url(#cursor-bezel-sheen)"
        stroke-width="1"
      />
    </svg>
  </div>
</div>

<style>
  .cursor-dot,
  .cursor-pill {
    position: fixed;
    top: 0;
    left: 0;
    pointer-events: none;
    /* Body-level fixed layers in the maximum stacking order so the whole
       cursor (dot, shadow, glass, bezel) always paints above page UI,
       headers and overlays. */
    z-index: 2147483647;
  }

  .cursor-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--ultra);
    opacity: 0;
    transition: opacity 0.3s ease;
  }

  .cursor-dot.ready {
    opacity: 1;
  }

  .cursor-dot.ready.faded {
    opacity: 0;
  }

  .cursor-pill {
    width: 180px;
    height: 120px;
    visibility: hidden;
  }

  .cursor-pill__lens {
    position: absolute;
    inset: 0;
    pointer-events: none;
    transform-origin: center;
  }

  .cursor-pill__shadow {
    position: absolute;
    top: 30px;
    left: 30px;
    width: 120px;
    height: 60px;
    border-radius: 999px;
    background: rgba(0, 0, 0, 0.055);
    filter: blur(14px);
    transform: translateY(4px) scale(0.12);
    transform-origin: center;
    opacity: 0;
    will-change: transform, opacity;
  }

  .cursor-pill__bezel {
    position: absolute;
    top: 30px;
    left: 30px;
    width: 120px;
    height: 60px;
    pointer-events: none;
    overflow: visible;
    transform: scale(0.12);
    transform-origin: center;
    opacity: 0;
    will-change: transform, opacity;
  }

  .cursor-pill__glass {
    position: absolute;
    inset: 0;
    pointer-events: none;
    clip-path: path("M 60 30 H 120 A 30 30 0 0 1 120 90 H 60 A 30 30 0 0 1 60 30 Z");
    background: rgba(0, 0, 0, 0.04);
    transform: scale(0.12);
    transform-origin: center;
    opacity: 0;
    will-change: transform, opacity;
    -webkit-backdrop-filter: blur(1px);
    backdrop-filter: blur(1px);
    -webkit-backdrop-filter: url(#cursor-liquid-glass);
    backdrop-filter: url(#cursor-liquid-glass);
  }

</style>
