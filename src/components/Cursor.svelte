<script lang="ts">
  import { onMount } from "svelte";
  import { gsap } from "../scripts/gsap";

  let dot: HTMLElement | undefined = $state();
  let pill: HTMLElement | undefined = $state();

  let targetX = 0;
  let targetY = 0;
  let currentX = 0;
  let currentY = 0;
  let reduced = false;
  let hovered = false;

  onMount(() => {
    reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const onMove = (event: PointerEvent) => {
      targetX = event.clientX;
      targetY = event.clientY;
      hovered = !!(event.target as HTMLElement).closest('a, button, [role="button"]');
    };

    window.addEventListener("pointermove", onMove);

    let ticker: number | undefined;
    const update = () => {
      if (reduced) {
        currentX = targetX;
        currentY = targetY;
      } else {
        currentX += (targetX - currentX) * 0.18;
        currentY += (targetY - currentY) * 0.18;
      }
      if (dot) {
        gsap.set(dot, { transform: `translate3d(${currentX}px, ${currentY}px, 0)` });
      }
      if (pill) {
        gsap.set(pill, { transform: `translate3d(${currentX}px, ${currentY}px, 0)` });
      }
    };

    gsap.ticker.add(update);
    return () => {
      window.removeEventListener("pointermove", onMove);
      gsap.ticker.remove(update);
    };
  });

  $effect(() => {
    if (!pill || !dot) return;
    if (hovered) {
      if (reduced) {
        gsap.set(pill, { width: 40, height: 20, opacity: 1 });
        gsap.set(dot, { opacity: 0 });
      } else {
        gsap.to(pill, { width: 40, height: 20, opacity: 1, duration: 0.4, ease: "power2.out" });
        gsap.to(dot, { opacity: 0, duration: 0.3 });
      }
    } else {
      if (reduced) {
        gsap.set(pill, { width: 8, height: 4, opacity: 0 });
        gsap.set(dot, { opacity: 1 });
      } else {
        gsap.to(pill, { width: 8, height: 4, opacity: 0, duration: 0.3, ease: "power2.in" });
        gsap.to(dot, { opacity: 1, duration: 0.3 });
      }
    }
  });
</script>

<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <defs>
    <filter id="cursor-liquid-glass">
      <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" result="noise" />
      <feDisplacementMap in="SourceGraphic" in2="noise" scale="6" />
      <feGaussianBlur in="SourceGraphic" stdDeviation="1.5" result="blur" />
      <feMerge>
        <feMergeNode in="blur" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
  </defs>
</svg>

<div class="cursor-dot" bind:this={dot} aria-hidden="true"></div>
<div class="cursor-pill" bind:this={pill} aria-hidden="true"></div>

<style>
  .cursor-dot {
    position: fixed;
    top: 0;
    left: 0;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--ultra);
    pointer-events: none;
    z-index: 9999;
    opacity: 1;
  }

  .cursor-pill {
    position: fixed;
    top: 0;
    left: 0;
    width: 8px;
    height: 4px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.25);
    pointer-events: none;
    z-index: 9999;
    opacity: 0;
    filter: url(#cursor-liquid-glass);
  }
</style>
