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
      const target = event.target as HTMLElement | null;
      hovered = !!(target && target.closest && target.closest('a, button, [role="button"]'));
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
</script>

<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <defs>
    <filter id="cursor-liquid-glass">
      <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" result="noise" />
      <feDisplacementMap in="SourceGraphic" in2="noise" scale="2" />
    </filter>
  </defs>
</svg>

<div class="cursor-dot" bind:this={dot} aria-hidden="true" class:faded={hovered} data-hovered={hovered}></div>
<div class="cursor-pill" bind:this={pill} aria-hidden="true" class:visible={hovered} data-hovered={hovered}></div>

<style>
  .cursor-dot,
  .cursor-pill {
    position: fixed;
    top: 0;
    left: 0;
    border-radius: 999px;
    pointer-events: none;
    z-index: 9999;
    transition: opacity 0.3s ease;
  }

  .cursor-dot {
    width: 8px;
    height: 4px;
    background: linear-gradient(135deg, rgba(255, 255, 255, 0.22), rgba(255, 255, 255, 0.04) 70%);
    box-shadow:
      inset 0 0 0 1px rgba(255, 255, 255, 0.4),
      0 8px 20px rgba(15, 15, 14, 0.18);
    -webkit-backdrop-filter: blur(8px) saturate(160%);
    backdrop-filter: blur(8px) saturate(160%);
    filter: url(#cursor-liquid-glass);
  }

  .cursor-dot.faded {
    opacity: 0;
  }

  .cursor-pill {
    width: 8px;
    height: 4px;
    opacity: 0;
    background: linear-gradient(135deg, rgba(255, 255, 255, 0.22), rgba(255, 255, 255, 0.04) 70%);
    box-shadow:
      inset 0 0 0 1px rgba(255, 255, 255, 0.4),
      0 8px 20px rgba(15, 15, 14, 0.18);
    -webkit-backdrop-filter: blur(8px) saturate(160%);
    backdrop-filter: blur(8px) saturate(160%);
    filter: url(#cursor-liquid-glass);
    transition:
      opacity 0.3s ease,
      width 0.4s cubic-bezier(0.16, 1, 0.3, 1),
      height 0.4s cubic-bezier(0.16, 1, 0.3, 1);
  }

  .cursor-pill.visible {
    opacity: 1;
    width: 40px;
    height: 20px;
  }
</style>
