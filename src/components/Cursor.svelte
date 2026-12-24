<script lang="ts">
  import { onMount } from "svelte";
  import { gsap } from "../scripts/gsap";

  let dot: HTMLElement | undefined = $state();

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
        const scale = hovered ? 1.5 : 1;
        gsap.set(dot, { transform: `translate3d(${currentX}px, ${currentY}px, 0) scale(${scale})` });
      }
    };

    gsap.ticker.add(update);
    return () => {
      window.removeEventListener("pointermove", onMove);
      gsap.ticker.remove(update);
    };
  });
</script>

<div class="cursor-dot" bind:this={dot} aria-hidden="true"></div>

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
  }
</style>
