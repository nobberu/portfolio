<script lang="ts">
  import { onMount } from "svelte";
  import { gsap } from "../scripts/gsap";

  let dot: HTMLElement | undefined = $state();
  let pill: HTMLElement | undefined = $state();
  let shadowEl: HTMLElement | undefined = $state();
  let glassEl: HTMLElement | undefined = $state();
  let bezelEl: SVGSVGElement | undefined = $state();

  let targetX = 0;
  let targetY = 0;
  let currentX = 0;
  let currentY = 0;
  let reduced = false;
  let appear = 0;
  let hovered = $state(false);
  let active = $state(false);

  onMount(() => {
    reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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
        shadowEl.style.transform = `scale(${lensScale})`;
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
      width="198"
      height="132"
      filterUnits="userSpaceOnUse"
      primitiveUnits="userSpaceOnUse"
      color-interpolation-filters="sRGB"
    >
      <feImage
        href="/cursor-lens-map.png"
        x="0"
        y="0"
        width="198"
        height="132"
        preserveAspectRatio="none"
        result="lens-map"
      />
      <feDisplacementMap
        in="SourceGraphic"
        in2="lens-map"
        scale="62.7"
        xChannelSelector="R"
        yChannelSelector="G"
        result="red-shift"
      />
      <feDisplacementMap
        in="SourceGraphic"
        in2="lens-map"
        scale="51.7"
        xChannelSelector="R"
        yChannelSelector="G"
        result="green-shift"
      />
      <feDisplacementMap
        in="SourceGraphic"
        in2="lens-map"
        scale="40.7"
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
    <div class="cursor-pill__glass" bind:this={glassEl}></div>
    <div class="cursor-pill__shadow" bind:this={shadowEl}></div>
    <svg class="cursor-pill__bezel" bind:this={bezelEl} viewBox="0 0 132 66" aria-hidden="true">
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
      d="M 33 1.1 H 99 A 31.9 31.9 0 0 1 99 64.9 H 33 A 31.9 31.9 0 0 1 33 1.1 Z"
      fill="none"
      stroke="rgba(0, 0, 0, 0.11)"
      stroke-width="1"
    />
    <path
      d="M 33 2.2 H 99 A 30.8 30.8 0 0 1 99 63.8 H 33 A 30.8 30.8 0 0 1 33 2.2 Z"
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
    width: 198px;
    height: 132px;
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
    top: 33px;
    left: 33px;
    width: 132px;
    height: 66px;
    border-radius: 999px;
    /* Painted above the glass as an outer-only shadow so the backdrop filter
       never samples it: the lens interior stays clean instead of picking up
       a smoky grey veil. Blur 28px matches the previous 14px Gaussian. */
    background: transparent;
    box-shadow: 0 8px 20px rgba(0, 0, 0, 0.075);
    transform: scale(0.12);
    transform-origin: center;
    opacity: 0;
    will-change: transform, opacity;
  }

  .cursor-pill__bezel {
    position: absolute;
    top: 33px;
    left: 33px;
    width: 132px;
    height: 66px;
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
    clip-path: path("M 66 33 H 132 A 33 33 0 0 1 132 99 H 66 A 33 33 0 0 1 66 33 Z");
    background: linear-gradient(rgba(0,0,0,0),rgba(0,0,0,0.05), rgba(0,0,0,0.15));
    transform: scale(0.12);
    transform-origin: center;
    opacity: 0;
    will-change: transform, opacity;
    -webkit-backdrop-filter: url(#cursor-liquid-glass);
    backdrop-filter: url(#cursor-liquid-glass);
  }

</style>
