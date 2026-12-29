<script lang="ts">
  import { onMount, tick } from "svelte";
  import { gsap, ScrollTrigger } from "../scripts/gsap";

  type Phase = 0 | 1 | 2;

  type Resident = {
    id: string;
    initial: string;
    name: string;
    meta: string;
    note: string;
    risk: "steady" | "priority";
    riskLabel: string;
    actionLabel: string;
    actionDone: string;
    doneLabel: string;
    done: boolean;
  };

  const starterResidents: Resident[] = [
    {
      id: "soepardi",
      initial: "S",
      name: "Mbah Soepardi",
      meta: "76 tahun · RT 01 / RW 10",
      note: "Balasan pagi: “Sudah sarapan, obat sudah diminum.”",
      risk: "steady",
      riskLabel: "Stabil",
      actionLabel: "Tandai sudah disapa",
      actionDone: "Sudah disapa",
      doneLabel: "Sapaan selesai",
      done: false,
    },
    {
      id: "kartowijoyo",
      initial: "K",
      name: "Mbah Kartowijoyo",
      meta: "82 tahun · RT 01 / RW 10",
      note: "Belum ada balasan. Tirah baring — jadwalkan kunjungan tetangga.",
      risk: "priority",
      riskLabel: "Prioritas",
      actionLabel: "Tugaskan relawan",
      actionDone: "Relawan ditugaskan",
      doneLabel: "Kunjungan aktif",
      done: false,
    },
  ];

  let residents = $state<Resident[]>(structuredClone(starterResidents));
  let phase = $state<Phase>(0);
  let enhanced = $state(false);
  let track: HTMLElement | undefined = $state();
  let pin: HTMLElement | undefined = $state();
  let phaseNav: HTMLElement | undefined = $state();
  let phaseLens: HTMLElement | undefined = $state();
  let phaseGlass: HTMLElement | undefined = $state();
  let phaseShadow: HTMLElement | undefined = $state();
  let phaseBezel: SVGSVGElement | undefined = $state();

  let motionContext: gsap.Context | undefined;
  let scrollTrigger: ScrollTrigger | undefined;
  let modeVersion = 0;

  const doneCount = $derived(residents.filter((resident) => resident.done).length);
  const changed = $derived(doneCount > 0);
  const announcement = $derived(
    residents
      .map((resident) => `${resident.name}: ${resident.done ? resident.doneLabel : "belum ditindaklanjuti"}`)
      .join(". "),
  );

  const steps: { id: Phase; label: string }[] = [
    { id: 0, label: "Notes" },
    { id: 1, label: "System" },
    { id: 2, label: "Live" },
  ];

  function toggleResident(id: string) {
    residents = residents.map((resident) =>
      resident.id === id ? { ...resident, done: !resident.done } : resident,
    );
  }

  function resetDemo() {
    residents = structuredClone(starterResidents);
  }

  function canEnhance() {
    const motionOK = window.matchMedia("(prefers-reduced-motion: no-preference)").matches;
    const roomy = window.innerWidth >= 980 ? window.innerHeight >= 560 : window.innerHeight >= 720;
    return motionOK && roomy;
  }

  function buildTimeline() {
    if (!track || !pin) return;

    motionContext = gsap.context(() => {
      const stepElements = gsap.utils.toArray<HTMLElement>(".step", pin);
      if (stepElements.length !== 3) return;
      const [notes, system, live] = stepElements;
      const notesBoard = pin!.querySelector<HTMLElement>(".board--notes");
      const buildBoard = pin!.querySelector<HTMLElement>(".board--build");
      const liveBoard = pin!.querySelector<HTMLElement>(".live-board");

      const compact = window.innerWidth <= 900 || window.matchMedia("(pointer: coarse)").matches;

      gsap.set(stepElements, { opacity: 0, y: 30 });
      gsap.set(notes, { opacity: 1, y: 0 });

      const scrubVal = compact ? 0.25 : 0.6;
      const anticipatePinVal = compact ? 0 : 1;

      const timeline = gsap.timeline({
        defaults: { ease: "power2.inOut" },
        scrollTrigger: {
          trigger: track,
          start: "top top",
          end: () => `+=${Math.round(window.innerHeight * 2.15)}`,
          pin,
          pinSpacing: true,
          scrub: scrubVal,
          anticipatePin: anticipatePinVal,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const next: Phase = self.progress < 0.36 ? 0 : self.progress < 0.70 ? 1 : 2;
            if (next !== phase) phase = next;
          },
        },
      });

      if (notesBoard) {
        timeline.fromTo(
          notesBoard,
          compact ? { y: 24 } : { y: 24, scale: 0.98 },
          compact ? { y: 0, duration: 0.20, ease: "power2.out" } : { y: 0, scale: 1, duration: 0.30, ease: "power2.out" },
          0,
        );
      }

      timeline
        .to(notes, { opacity: 0, y: -26, duration: 0.16, ease: "power1.in" }, 0.30)
        .fromTo(
          system,
          { opacity: 0, y: 30 },
          { opacity: 1, y: 0, duration: 0.16, ease: "power1.out" },
          0.34,
        );

      if (buildBoard) {
        timeline.fromTo(
          buildBoard,
          compact ? { y: 26 } : { y: 26, scale: 0.98 },
          compact ? { y: 0, duration: 0.20, ease: "power2.out" } : { y: 0, scale: 1, duration: 0.30, ease: "power2.out" },
          0.34,
        );
      }

      timeline
        .to(system, { opacity: 0, y: -26, duration: 0.16, ease: "power1.in" }, 0.62)
        .fromTo(
          live,
          { opacity: 0, y: 30 },
          { opacity: 1, y: 0, duration: 0.16, ease: "power1.out" },
          0.66,
        );

      if (liveBoard) {
        timeline.fromTo(
          liveBoard,
          compact ? { y: 26 } : { y: 26, scale: 0.98 },
          compact ? { y: 0, duration: 0.20, ease: "power2.out" } : { y: 0, scale: 1, duration: 0.34, ease: "power2.out" },
          0.66,
        );
      }

      scrollTrigger = timeline.scrollTrigger as ScrollTrigger;
    }, pin);

    requestAnimationFrame(() => ScrollTrigger.refresh());
  }

  async function applyMode() {
    const next = canEnhance();
    if (next === enhanced) return;

    const version = ++modeVersion;
    motionContext?.revert();
    motionContext = undefined;
    scrollTrigger = undefined;

    enhanced = next;
    phase = 0;

    if (!enhanced) return;

    await tick();
    if (version !== modeVersion || !enhanced || !track || !pin) return;
    buildTimeline();
  }

  function goToPhase(target: Phase) {
    if (!enhanced || !scrollTrigger) {
      phase = target;
      return;
    }

    const progress = target === 0 ? 0.06 : target === 1 ? 0.5 : 0.88;
    const top = scrollTrigger.start + (scrollTrigger.end - scrollTrigger.start) * progress;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top, behavior: reduce ? "auto" : "smooth" });
  }

  function positionPhaseLens(target: Phase, animate = true) {
    if (!phaseNav || !phaseLens) return;
    const buttons = phaseNav.querySelectorAll<HTMLButtonElement>(".phase-btn");
    const button = buttons[target];
    if (!button) return;

    const navRect = phaseNav.getBoundingClientRect();
    const rect = button.getBoundingClientRect();
    const x = rect.left - navRect.left + rect.width / 2 - 99;
    const y = rect.top - navRect.top + rect.height / 2 - 66;
    const scaleX = Math.max((rect.width + 22) / 132, 0.9);
    const scaleY = Math.min((rect.height + 10) / 66, 1);
    const layers = [phaseGlass, phaseShadow, phaseBezel].filter(
      (layer): layer is HTMLElement | SVGSVGElement => Boolean(layer),
    );

    if (animate) {
      gsap.to(phaseLens, { x, y, opacity: 1, duration: 0.5, ease: "power3.out", overwrite: "auto" });
      gsap.to(layers, {
        scaleX,
        scaleY,
        duration: 0.35,
        ease: "power3.out",
        overwrite: "auto",
      });
    } else {
      gsap.set(phaseLens, { x, y, opacity: 1 });
      gsap.set(layers, { scaleX, scaleY });
    }
  }

  $effect(() => {
    if (!enhanced) return;
    const active = phase;
    tick().then(() => {
      if (enhanced) positionPhaseLens(active, true);
    });
  });

  onMount(() => {
    applyMode();

    let resizeRaf = 0;
    let lastW = window.innerWidth;
    let lastH = window.innerHeight;
    const onResize = () => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        // Skip resize events that are just height jitter (e.g., URL bar show/hide)
        if (Math.abs(w - lastW) < 2 && Math.abs(h - lastH) < 90) return;
        lastW = w;
        lastH = h;
        applyMode();
        ScrollTrigger.refresh();
        tick().then(() => positionPhaseLens(phase, false));
      });
    };

    const motionQuery = window.matchMedia("(prefers-reduced-motion: no-preference)");
    const onMotionChange = () => applyMode();

    window.addEventListener("resize", onResize, { passive: true });
    motionQuery.addEventListener?.("change", onMotionChange);

    const refreshAfterFonts = () => {
      if (enhanced) {
        ScrollTrigger.refresh();
        tick().then(() => positionPhaseLens(phase, false));
      }
    };
    document.fonts?.ready.then(refreshAfterFonts).catch(() => {});

    return () => {
      window.removeEventListener("resize", onResize);
      motionQuery.removeEventListener?.("change", onMotionChange);
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      modeVersion++;
      motionContext?.revert();
      motionContext = undefined;
    };
  });
</script>

<section
  id="throughline"
  class:is-enhanced={enhanced}
  class="throughline"
  data-scene="display"
  data-signature="throughline"
  data-header-dark
  aria-labelledby="throughline-title"
>
  <div class="throughline-track" bind:this={track}>
    <div class="throughline-pin" bind:this={pin}>
      <span class="throughline-seam" aria-hidden="true"></span>

      <header class="throughline-head">
        <div>
          <h2 id="throughline-title" class="throughline-title">One idea, from note to live.</h2>
        </div>

        {#if enhanced}
          <nav class="phase-nav" aria-label="Throughline phases" bind:this={phaseNav} data-cursor-lens="off">
            <div class="phase-lens" aria-hidden="true" bind:this={phaseLens}>
              <div class="phase-lens__glass" bind:this={phaseGlass}></div>
              <div class="phase-lens__shadow" bind:this={phaseShadow}></div>
              <svg class="phase-lens__bezel" bind:this={phaseBezel} viewBox="0 0 132 66" aria-hidden="true">
                <defs>
                  <linearGradient id="phase-bezel-sheen" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stop-color="#ffffff" stop-opacity="0.95" />
                    <stop offset="0.25" stop-color="#ffffff" stop-opacity="0.35" />
                    <stop offset="0.5" stop-color="#ffffff" stop-opacity="0.06" />
                    <stop offset="0.75" stop-color="#ffffff" stop-opacity="0.35" />
                    <stop offset="1" stop-color="#ffffff" stop-opacity="0.9" />
                  </linearGradient>
                </defs>
                <path
                  d="M 33 0.5 H 99 A 32.5 32.5 0 0 1 99 65.5 H 33 A 32.5 32.5 0 0 1 33 0.5 Z"
                  fill="none"
                  stroke="url(#phase-bezel-sheen)"
                  stroke-width="1"
                />
              </svg>
            </div>
            {#each steps as step (step.id)}
              <button
                type="button"
                class="phase-btn"
                aria-current={phase === step.id ? "step" : undefined}
                aria-label={`Jump to phase ${step.id + 1}: ${step.label}`}
                onclick={() => goToPhase(step.id)}
              >
                {step.label}
              </button>
            {/each}
          </nav>
        {/if}
      </header>

      <div class="throughline-viewport">
        <!-- Phase 1: design notes -->
        <article
          class="step"
          class:is-active={phase === 0}
          class:is-past={phase > 0}
          aria-hidden={enhanced && phase !== 0 ? "true" : undefined}
          inert={enhanced && phase !== 0 ? true : undefined}
        >
          <div class="step-copy">
            <p class="step-kicker">Phase one</p>
            <h3 class="step-title">Start with what matters.</h3>
            <p class="step-text">
              Before any component, I write down what the interface must do: who needs attention first, what a
              check-in feels like, and where the thread could break.
            </p>
            <p class="step-note">The brief for Kabarin's morning dashboard — two residents, two next steps.</p>
          </div>

          <div class="step-visual">
            <div class="board board--notes" aria-hidden="true">
              <div class="board-bar">
                <span>Kabarin — dashboard notes</span>
                <span class="board-bar__dot"></span>
              </div>

              <div class="sketch">
                <div class="sketch-side">
                  <span class="sk-mark">k.</span>
                  <span class="sk-bar w90"></span>
                  <span class="sk-bar w70"></span>
                  <span class="sk-bar w80"></span>
                  <span class="sk-bar w60"></span>
                </div>
                <div class="sketch-main">
                  <div class="sk-top">
                    <span class="sk-chip">Sapaan pagi</span>
                    <span class="sk-dots"><i></i><i></i><i></i></span>
                  </div>
                  <div class="sk-card">
                    <span class="sk-avatar"></span>
                    <span class="sk-lines"><i class="w70"></i><i class="w45"></i></span>
                    <span class="sk-pill"></span>
                  </div>
                  <div class="sk-card sk-card--alert">
                    <span class="sk-avatar"></span>
                    <span class="sk-lines"><i class="w60"></i><i class="w40"></i></span>
                    <span class="sk-pill sk-pill--fill"></span>
                  </div>
                  <div class="sk-flow">
                    <span>reply</span>
                    <i></i>
                    <span>triage</span>
                    <i></i>
                    <span>escalate?</span>
                  </div>
                </div>
              </div>

              <p class="sticky sticky--peach">Who needs attention first?</p>
              <p class="sticky sticky--peri">One-tap daily check-in</p>
              <p class="sticky sticky--paper">Escalate with context, not noise</p>
            </div>
          </div>
        </article>

        <!-- Phase 2: build -->
        <article
          class="step"
          class:is-active={phase === 1}
          class:is-past={phase > 1}
          aria-hidden={enhanced && phase !== 1 ? "true" : undefined}
          inert={enhanced && phase !== 1 ? true : undefined}
        >
          <div class="step-copy">
            <p class="step-kicker">Phase two</p>
            <h3 class="step-title">Give every decision a name.</h3>
            <p class="step-text">
              Notes become tokens and components: semantic colour, spacing and type, wired into accessible markup.
              From here, the build is checked, not guessed.
            </p>
            <p class="step-note">Real tokens and logic from Kabarin's interface foundations.</p>
          </div>

          <div class="step-visual">
            <div class="board board--build" aria-hidden="true">
              <div class="code-pane">
                <div class="pane-bar">
                  <span class="pane-dots"><i></i><i></i><i></i></span>
                  <span class="pane-name">tokens.css</span>
                </div>
                <pre class="code"><span class="c-sel">:root</span> &#123;
  <span class="c-key">--primary</span>: <span class="c-val">var(--ultra)</span>;
  <span class="c-key">--surface-low</span>: <span class="c-val">#f3f4f8</span>;
  <span class="c-key">--periwinkle</span>: <span class="c-val">var(--periwinkle)</span>;
  <span class="c-key">--peach</span>: <span class="c-val">#fce4cf</span>;
  <span class="c-key">--rose</span>: <span class="c-val">#fadada</span>;
  <span class="c-key">--radius</span>: <span class="c-val">12px</span>;
&#125;

<span class="c-cmt">// risk-score-card.svelte</span>
<span class="c-key">let</span> tone = <span class="c-fn">$derived</span>(
  score &gt;= <span class="c-val">70</span> ? <span class="c-str">"high"</span> :
  score &gt;= <span class="c-val">40</span> ? <span class="c-str">"watch"</span> : <span class="c-str">"steady"</span>
);</pre>
              </div>

              <div class="inspect-pane">
                <div class="inspect-head">
                  <span class="inspect-title">Inspect</span>
                  <span class="inspect-chip">risk-score</span>
                </div>

                <div class="swatch-list">
                  <div class="swatch"><i style="background:var(--ultra)"></i><span>Primary</span><code>var(--ultra)</code></div>
                  <div class="swatch"><i style="background:var(--periwinkle)"></i><span>Periwinkle</span><code>var(--periwinkle)</code></div>
                  <div class="swatch"><i style="background:#fce4cf"></i><span>Peach</span><code>#FCE4CF</code></div>
                  <div class="swatch"><i style="background:#fadada"></i><span>Rose</span><code>#FADADA</code></div>
                </div>

                <div class="specimen">
                  <p class="specimen-kicker">Display / 22</p>
                  <p class="specimen-type">Halo, Kader</p>
                  <p class="specimen-body">Pantauan harian warga lansia binaan.</p>
                </div>

                <div class="space-row">
                  <span></span><span></span><span></span><span></span><span></span>
                </div>
              </div>
            </div>
          </div>
        </article>

        <!-- Phase 3: live -->
        <article
          class="step"
          class:is-active={phase === 2}
          aria-hidden={enhanced && phase !== 2 ? "true" : undefined}
          inert={enhanced && phase !== 2 ? true : undefined}
        >
          <div class="step-copy">
            <p class="step-kicker">Phase three</p>
            <h3 class="step-title">Then let people use it.</h3>
            <p class="step-text">
              The same notes and tokens are now a working interface. Mark a morning check-in done or send a
              volunteer to knock — the state and copy respond.
            </p>
            <div class="step-meta">
              <p class="step-note">Live component · sample residents, no backend. Resets on reload.</p>
              {#if changed}
                <button type="button" class="reset-btn" onclick={resetDemo}>Reset demo</button>
              {/if}
            </div>
          </div>

          <div class="step-visual">
            <div class="live-board">
              <div class="live-head">
                <div>
                  <p class="live-kicker">Kabarin · RT 01 / RW 10</p>
                  <h4 class="live-title">Sapaan pagi</h4>
                </div>
                <p class="live-count"><strong>{doneCount}</strong> dari 2 tindak lanjut</p>
              </div>

              <div class="residents">
                {#each residents as resident (resident.id)}
                  <div class="resident" class:resident--done={resident.done}>
                    <div class="res-head">
                      <div class="res-id">
                        <span class="res-avatar" class:res-avatar--priority={resident.risk === "priority"}>
                          {resident.initial}
                        </span>
                        <div>
                          <p class="res-name">{resident.name}</p>
                          <p class="res-meta">{resident.meta}</p>
                        </div>
                      </div>
                      <div class="res-pills">
                        <span class="pill" class:pill--priority={resident.risk === "priority"}>{resident.riskLabel}</span>
                        {#if resident.done}
                          <span class="pill pill--done">{resident.doneLabel}</span>
                        {/if}
                      </div>
                    </div>

                    <div class="res-body">
                      <p class="res-note">{resident.note}</p>
                      <button
                        type="button"
                        class="res-action"
                        class:res-action--done={resident.done}
                        aria-pressed={resident.done}
                        onclick={() => toggleResident(resident.id)}
                      >
                        {#if resident.done}
                          <span class="tick" aria-hidden="true">✓</span> {resident.actionDone}
                        {:else}
                          {resident.actionLabel}
                        {/if}
                      </button>
                    </div>
                  </div>
                {/each}
              </div>

              <div class="live-foot" aria-hidden="true">
                <span>Balasan WhatsApp</span>
                <i></i>
                <span>Triase AI</span>
                <i></i>
                <span>Eskalasi bertingkat</span>
              </div>

              <p class="sr-only" aria-live="polite">{announcement}</p>
            </div>
          </div>
        </article>
      </div>
    </div>
  </div>
</section>

<style>
  .throughline {
    position: relative;
    background: var(--accent);
    color: var(--paper);
    isolation: isolate;
  }

  .throughline-track {
    position: relative;
    padding-block: clamp(4.5rem, 8vw, 7rem);
  }

  .throughline-pin {
    position: relative;
    width: min(100% - (var(--gutter) * 2), var(--max));
    margin-inline: auto;
    display: flex;
    flex-direction: column;
    gap: clamp(2.5rem, 5vw, 4.5rem);
  }

  .throughline-seam {
    display: none;
  }

  .throughline.is-enhanced .throughline-track {
    padding-block: 0;
  }

  .throughline.is-enhanced .throughline-pin {
    height: 100vh;
    height: 100svh;
    padding-top: calc(var(--header-h) + clamp(1rem, 2.6vh, 1.9rem));
    padding-bottom: clamp(1rem, 2.6vh, 2rem);
    gap: clamp(0.8rem, 1.8vh, 1.4rem);
  }

  .throughline.is-enhanced .throughline-seam {
    display: block;
    position: absolute;
    top: 0;
    bottom: 0;
    left: 36.2%;
    width: 1px;
    background: linear-gradient(
      to bottom,
      transparent,
      rgba(244, 242, 236, 0.2) 10%,
      rgba(244, 242, 236, 0.2) 92%,
      transparent
    );
    pointer-events: none;
  }

  .throughline.is-enhanced .throughline-seam::after {
    content: "";
    position: absolute;
    top: calc(var(--header-h) + 1.4rem);
    left: -3px;
    width: 7px;
    height: 7px;
    background: var(--paper);
  }

  .throughline-head {
    position: relative;
    z-index: 2;
    flex: none;
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 1rem 2rem;
    flex-wrap: wrap;
  }

  .throughline-label {
    margin-bottom: 0.6rem;
    font-family: var(--font-serif);
    font-style: italic;
    font-size: 1.15rem;
    font-weight: 400;
    line-height: 1.2;
    letter-spacing: 0;
    color: rgba(244, 242, 236, 0.92);
  }

  .throughline-title {
    max-width: 18ch;
    font-size: clamp(2.05rem, 3.9vw, 3.7rem);
    line-height: 0.93;
    letter-spacing: -0.052em;
    font-weight: 640;
    color: var(--paper);
    text-wrap: balance;
  }

  .phase-nav {
    position: relative;
    display: flex;
    align-items: center;
    gap: clamp(1rem, 2.4vw, 2rem);
    padding-bottom: 0.2rem;
  }

  .phase-lens {
    position: absolute;
    top: 0;
    left: 0;
    width: 198px;
    height: 132px;
    pointer-events: none;
    z-index: 0;
    opacity: 0;
    will-change: transform, opacity;
  }

  .phase-lens__glass {
    position: absolute;
    inset: 0;
    pointer-events: none;
    clip-path: path("M 66 33 H 132 A 33 33 0 0 1 132 99 H 66 A 33 33 0 0 1 66 33 Z");
    background: linear-gradient(rgba(0, 0, 0, 0), rgba(0, 0, 0, 0.05), rgba(0, 0, 0, 0.15));
    transform-origin: center;
    will-change: auto;
    -webkit-backdrop-filter: blur(10px) saturate(150%);
    backdrop-filter: blur(10px) saturate(150%);
  }

  @media (max-width: 720px) {
    .phase-lens__glass {
      /* Glass + liquid-glass SVG filter is heavy on mobile compositors. */
      will-change: auto;
      -webkit-backdrop-filter: blur(6px) saturate(100%);
      backdrop-filter: blur(6px) saturate(100%);
      background: linear-gradient(rgba(0, 0, 0, 0), rgba(0, 0, 0, 0.05), rgba(0, 0, 0, 0.12));
    }
  }

  @media (max-width: 480px) {
    .phase-lens__glass {
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
    }
  }

  .phase-lens__shadow {
    position: absolute;
    top: 33px;
    left: 33px;
    width: 132px;
    height: 66px;
    border-radius: 999px;
    background: transparent;
    box-shadow: 0 10px 24px rgba(0, 0, 0, 0.22);
    transform-origin: center;
    will-change: auto;
  }

  .phase-lens__bezel {
    position: absolute;
    top: 33px;
    left: 33px;
    width: 132px;
    height: 66px;
    overflow: visible;
    pointer-events: none;
    transform-origin: center;
    will-change: auto;
  }

  .phase-btn {
    position: relative;
    z-index: 1;
    min-height: 3rem;
    min-width: 3rem;
    padding: 0.5rem 0.9rem;
    font-size: 0.875rem;
    font-weight: 550;
    letter-spacing: -0.005em;
    color: rgba(244, 242, 236, 0.9);
    transition: color 240ms var(--ease-soft);
  }

  .phase-btn:hover {
    color: #fff;
  }

  .phase-btn[aria-current="step"] {
    color: #fff;
  }

  .throughline-viewport {
    position: relative;
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    gap: clamp(4rem, 7vw, 6rem);
  }

  .step {
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 0.64fr) minmax(0, 1.36fr);
    column-gap: clamp(2rem, 5vw, 5rem);
    align-items: center;
  }

  .throughline.is-enhanced .throughline-viewport {
    display: block;
  }

  .throughline.is-enhanced .step {
    position: absolute;
    inset: 0;
    height: 100%;
    opacity: 0;
    pointer-events: none;
    will-change: opacity, transform;
  }

  .throughline.is-enhanced .step.is-active {
    pointer-events: auto;
  }

  .step-copy {
    position: relative;
    z-index: 2;
    min-width: 0;
  }

  .step-kicker {
    margin-bottom: 0.95rem;
    font-family: var(--font-serif);
    font-style: italic;
    font-size: 1.15rem;
    font-weight: 400;
    line-height: 1.2;
    letter-spacing: 0;
    color: rgba(244, 242, 236, 0.94);
  }

  .step-title {
    font-size: clamp(1.95rem, 3vw, 3.1rem);
    line-height: 0.95;
    letter-spacing: -0.044em;
    font-weight: 600;
    color: var(--paper);
    max-width: 12ch;
    text-wrap: balance;
  }

  .step-text {
    margin-top: 1.15rem;
    font-size: clamp(0.98rem, 1.12vw, 1.075rem);
    line-height: 1.52;
    color: rgba(244, 242, 236, 0.95);
    max-width: 34ch;
  }

  .step-note {
    margin-top: 1.15rem;
    font-family: var(--font-serif);
    font-style: italic;
    font-size: 1.05rem;
    line-height: 1.4;
    letter-spacing: 0;
    color: rgba(244, 242, 236, 0.92);
    max-width: 34ch;
  }

  .step-visual {
    position: relative;
    z-index: 2;
    min-width: 0;
    display: flex;
    justify-content: flex-end;
    align-items: center;
  }

  .board {
    width: 100%;
    height: clamp(25rem, 56svh, 34rem);
    border-radius: clamp(1.25rem, 2vw, 1.85rem);
    overflow: hidden;
    box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.14), 0 2px 4px rgba(0, 0, 0, 0.2),
      0 28px 56px -18px rgba(0, 0, 0, 0.38), 0 70px 110px -50px rgba(0, 0, 0, 0.42);
  }

  /* Notes board */
  .board--notes {
    position: relative;
    padding: clamp(1rem, 2vw, 1.75rem);
    background-color: #f4f2ec;
    background-image: radial-gradient(rgba(15, 15, 14, 0.14) 1px, transparent 1.2px);
    background-size: 18px 18px;
    color: var(--ink);
  }

  .board-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 0.8125rem;
    font-weight: 600;
    letter-spacing: -0.01em;
    color: rgba(15, 15, 14, 0.62);
  }

  .board-bar__dot {
    width: 0.5rem;
    height: 0.5rem;
    border-radius: 50%;
    background: var(--ultra);
  }

  .sketch {
    position: absolute;
    left: 6%;
    right: 9%;
    top: 12%;
    bottom: 9%;
    display: flex;
    gap: 0;
    background: #fbfaf6;
    border: 1.5px solid rgba(15, 15, 14, 0.78);
    border-radius: 1rem;
    box-shadow: 0 16px 36px rgba(15, 15, 14, 0.12);
    transform: rotate(-1.1deg);
    overflow: hidden;
  }

  .sketch-side {
    width: 21%;
    flex: none;
    padding: 1.1rem 0.9rem;
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
    background: rgba(227, 229, 246, 0.55);
    border-right: 1.5px solid rgba(15, 15, 14, 0.78);
  }

  .sk-mark {
    align-self: flex-start;
    width: 1.75rem;
    height: 1.75rem;
    display: grid;
    place-items: center;
    margin-bottom: 0.5rem;
    border-radius: 0.5rem;
    background: var(--ultra);
    color: #fff;
    font-size: 0.8125rem;
    font-weight: 700;
    line-height: 1;
  }

  .sk-bar {
    display: block;
    height: 0.4rem;
    border-radius: 999px;
    background: rgba(15, 15, 14, 0.18);
  }

  .w40 { width: 40%; }
  .w45 { width: 45%; }
  .w60 { width: 60%; }
  .w70 { width: 70%; }
  .w80 { width: 80%; }
  .w90 { width: 90%; }

  .sketch-main {
    flex: 1;
    min-width: 0;
    padding: 1.1rem 1.15rem;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  .sk-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 0.5rem;
  }

  .sk-chip {
    padding: 0.32rem 0.7rem;
    border-radius: 999px;
    background: var(--periwinkle);
    color: var(--accent);
    font-size: 0.72rem;
    font-weight: 650;
    line-height: 1.1;
  }

  .sk-dots {
    display: flex;
    gap: 0.25rem;
  }

  .sk-dots i {
    width: 0.36rem;
    height: 0.36rem;
    border-radius: 50%;
    background: rgba(15, 15, 14, 0.3);
  }

  .sk-card {
    display: flex;
    align-items: center;
    gap: 0.7rem;
    padding: 0.65rem 0.75rem;
    border: 1.5px solid rgba(15, 15, 14, 0.62);
    border-radius: 0.7rem;
    background: #fff;
  }

  .sk-card--alert {
    background: #fff8f1;
    border-color: #994703;
  }

  .sk-avatar {
    width: 1.7rem;
    height: 1.7rem;
    flex: none;
    border-radius: 50%;
    border: 1.5px solid rgba(15, 15, 14, 0.55);
    background: #f4f2ec;
  }

  .sk-card--alert .sk-avatar {
    background: #fadada;
    border-color: #8e2222;
  }

  .sk-lines {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 0.32rem;
  }

  .sk-lines i {
    display: block;
    height: 0.34rem;
    border-radius: 999px;
    background: rgba(15, 15, 14, 0.25);
  }

  .sk-pill {
    width: 3.6rem;
    height: 1.4rem;
    flex: none;
    border-radius: 999px;
    border: 1.5px solid rgba(15, 15, 14, 0.55);
  }

  .sk-pill--fill {
    background: #fce4cf;
    border-color: #994703;
  }

  .sk-flow {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    margin-top: auto;
    font-size: 0.68rem;
    font-weight: 600;
    color: rgba(15, 15, 14, 0.62);
    white-space: nowrap;
  }

  .sk-flow span {
    padding: 0.25rem 0.45rem;
    border: 1px dashed rgba(15, 15, 14, 0.45);
    border-radius: 0.4rem;
  }

  .sk-flow i {
    width: 0.9rem;
    height: 1.5px;
    background: rgba(15, 15, 14, 0.45);
  }

  .sticky {
    position: absolute;
    z-index: 2;
    padding: 0.8rem 1rem;
    border-radius: 0.45rem;
    font-family: var(--font-serif);
    font-style: italic;
    font-size: 1.08rem;
    line-height: 1.18;
    font-weight: 400;
    letter-spacing: 0;
    box-shadow: 0 1px 2px rgba(15, 15, 14, 0.08), 0 14px 30px -8px rgba(15, 15, 14, 0.22);
  }

  .sticky--peach {
    top: 13%;
    right: 3.5%;
    width: min(38%, 13rem);
    background: #fce4cf;
    color: #4a2609;
    transform: rotate(2.6deg);
  }

  .sticky--peri {
    left: 4%;
    bottom: 9%;
    width: min(35%, 12rem);
    background: var(--periwinkle);
    color: var(--accent);
    transform: rotate(-3deg);
  }

  .sticky--paper {
    right: 4%;
    bottom: 6%;
    width: min(38%, 13.5rem);
    background: #fffdf7;
    color: var(--ink);
    transform: rotate(1.7deg);
  }

  /* Build board */
  .board--build {
    display: flex;
    background: #0f1018;
    color: #f4f2ec;
  }

  .code-pane {
    flex: 1.18;
    min-width: 0;
    display: flex;
    flex-direction: column;
    background: #0f1018;
  }

  .pane-bar {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.95rem 1.15rem;
    border-bottom: 1px solid rgba(244, 242, 236, 0.1);
    font-size: 0.75rem;
    color: rgba(244, 242, 236, 0.55);
  }

  .pane-dots {
    display: flex;
    gap: 0.28rem;
  }

  .pane-dots i {
    width: 0.4rem;
    height: 0.4rem;
    border-radius: 50%;
    background: rgba(244, 242, 236, 0.26);
  }

  .pane-name {
    font-family: var(--font-mono);
    font-size: 0.72rem;
    letter-spacing: 0.01em;
  }

  .code {
    flex: 1;
    margin: 0;
    padding: clamp(0.9rem, 2vw, 1.35rem) clamp(0.9rem, 1.8vw, 1.5rem) 1.2rem;
    overflow: hidden;
    font-family: var(--font-mono);
    font-size: clamp(0.72rem, 1.02vw, 0.845rem);
    line-height: 1.66;
    color: #f4f2ec;
    white-space: pre;
    tab-size: 2;
  }

  .c-sel { color: #fff; font-weight: 600; }
  .c-key { color: var(--ultra-soft); }
  .c-val { color: #fbd6b8; }
  .c-fn { color: var(--ultra-soft); }
  .c-str { color: #f7c7c7; }
  .c-cmt { color: rgba(244, 242, 236, 0.38); }

  .inspect-pane {
    flex: 0.9;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: clamp(0.7rem, 1.5vh, 1rem);
    padding: clamp(1rem, 1.7vw, 1.45rem);
    background: #f4f2ec;
    color: var(--ink);
  }

  .inspect-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
  }

  .inspect-title {
    font-size: 0.8125rem;
    font-weight: 600;
    letter-spacing: -0.01em;
  }

  .inspect-chip {
    padding: 0.3rem 0.55rem;
    border-radius: 999px;
    background: var(--periwinkle);
    color: var(--accent);
    font-family: var(--font-mono);
    font-size: 0.66rem;
    line-height: 1.1;
  }

  .swatch-list {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.45rem 0.75rem;
  }

  .swatch {
    display: grid;
    grid-template-columns: 0.7rem minmax(0, 1fr);
    align-items: center;
    column-gap: 0.45rem;
    font-size: 0.71rem;
    line-height: 1.2;
    color: var(--ink-soft);
  }

  .swatch i {
    width: 0.7rem;
    height: 0.7rem;
    border-radius: 50%;
    box-shadow: inset 0 0 0 1px rgba(15, 15, 14, 0.14);
    grid-row: span 2;
  }

  .swatch span {
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .swatch code {
    font-family: var(--font-mono);
    font-size: 0.655rem;
    color: var(--muted);
  }

  .specimen {
    margin-top: 0.1rem;
    padding-top: clamp(0.65rem, 1.2vh, 0.9rem);
    border-top: 1px solid rgba(15, 15, 14, 0.12);
  }

  .specimen-kicker {
    font-size: 0.7rem;
    font-weight: 550;
    color: var(--muted);
  }

  .specimen-type {
    margin-top: 0.3rem;
    font-size: clamp(1.2rem, 1.8vw, 1.6rem);
    line-height: 1;
    font-weight: 700;
    letter-spacing: -0.05em;
    color: var(--accent);
  }

  .specimen-body {
    margin-top: 0.45rem;
    font-size: 0.76rem;
    line-height: 1.35;
    color: var(--muted);
  }

  .space-row {
    display: flex;
    align-items: flex-end;
    gap: 0.35rem;
    margin-top: auto;
  }

  .space-row span {
    height: 0.34rem;
    border-radius: 999px;
    background: rgba(15, 15, 14, 0.18);
  }

  .space-row span:nth-child(1) { width: 0.34rem; height: 0.34rem; border-radius: 50%; }
  .space-row span:nth-child(2) { width: 0.62rem; }
  .space-row span:nth-child(3) { width: 1rem; }
  .space-row span:nth-child(4) { width: 1.45rem; }
  .space-row span:nth-child(5) { width: 2.1rem; }

  /* Live board */
  .live-board {
    width: 100%;
    padding: clamp(1rem, 2vw, 1.6rem);
    border-radius: clamp(1.25rem, 2vw, 1.85rem);
    background: #fffdf9;
    color: var(--ink);
    box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.14), 0 2px 4px rgba(0, 0, 0, 0.2),
      0 28px 56px -18px rgba(0, 0, 0, 0.38), 0 70px 110px -50px rgba(0, 0, 0, 0.42);
  }

  .live-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 0.75rem 1.25rem;
    flex-wrap: wrap;
    margin-bottom: clamp(0.75rem, 1.6vh, 1.1rem);
  }

  .live-kicker {
    margin-bottom: 0.3rem;
    font-size: 0.75rem;
    font-weight: 550;
    color: var(--muted);
  }

  .live-title {
    font-size: clamp(1.55rem, 2.1vw, 2rem);
    line-height: 1;
    font-weight: 650;
    letter-spacing: -0.05em;
    color: var(--ink);
  }

  .live-count {
    font-size: 0.8125rem;
    font-weight: 500;
    color: var(--muted);
    white-space: nowrap;
  }

  .live-count strong {
    font-weight: 650;
    color: var(--accent);
    font-variant-numeric: tabular-nums;
  }

  .residents {
    display: flex;
    flex-direction: column;
    gap: clamp(0.55rem, 1.2vh, 0.75rem);
  }

  .resident {
    padding: clamp(0.8rem, 1.5vw, 1.1rem);
    border-radius: 1rem;
    background: #f3f4f8;
    transition: background-color 320ms var(--ease-soft);
  }

  .resident--done {
    background: #ebf3ee;
  }

  .res-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 0.65rem 1rem;
    flex-wrap: wrap;
  }

  .res-id {
    display: flex;
    align-items: center;
    gap: 0.65rem;
    min-width: 0;
  }

  .res-avatar {
    width: 2.45rem;
    height: 2.45rem;
    flex: none;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: var(--accent-soft);
    color: var(--accent);
    font-size: 0.95rem;
    font-weight: 650;
    line-height: 1;
  }

  .res-avatar--priority {
    background: #fadada;
    color: #7a1717;
  }

  .res-name {
    font-size: 1rem;
    line-height: 1.15;
    font-weight: 650;
    letter-spacing: -0.02em;
  }

  .res-meta {
    margin-top: 0.15rem;
    font-size: 0.75rem;
    line-height: 1.25;
    color: var(--muted);
  }

  .res-pills {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
  }

  .pill {
    display: inline-flex;
    align-items: center;
    padding: 0.28rem 0.55rem;
    border-radius: 999px;
    background: #dcecdf;
    color: #14532d;
    font-size: 0.72rem;
    font-weight: 650;
    line-height: 1.1;
    white-space: nowrap;
  }

  .pill--priority {
    background: #fadada;
    color: #7a1717;
  }

  .pill--done {
    background: var(--periwinkle);
    color: var(--accent);
  }

  .res-body {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem 1.25rem;
    margin-top: 0.7rem;
  }

  .res-note {
    flex: 1;
    min-width: 0;
    font-size: 0.845rem;
    line-height: 1.42;
    color: var(--ink-soft);
  }

  .res-action {
    flex: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.35rem;
    min-height: 2.6rem;
    padding: 0.58rem 1rem;
    border-radius: 999px;
    background: var(--ink);
    color: var(--paper);
    font-size: 0.8125rem;
    font-weight: 600;
    letter-spacing: -0.008em;
    line-height: 1.15;
    white-space: nowrap;
    transition: background-color 240ms var(--ease-soft), color 240ms var(--ease-soft),
      box-shadow 240ms var(--ease-soft);
  }

  .res-action:hover {
    background: var(--accent);
    color: #fff;
  }

  .res-action--done {
    background: transparent;
    color: var(--ink);
    box-shadow: inset 0 0 0 1.5px rgba(15, 15, 14, 0.28);
  }

  .res-action--done:hover {
    background: rgba(15, 15, 14, 0.07);
    color: var(--ink);
  }

  .tick {
    color: #1b6e3d;
    font-weight: 700;
  }

  .live-foot {
    display: flex;
    align-items: center;
    gap: 0.65rem;
    margin-top: clamp(0.75rem, 1.5vh, 1rem);
    padding-top: 0.8rem;
    border-top: 1px solid rgba(15, 15, 14, 0.12);
    font-size: 0.72rem;
    font-weight: 550;
    color: var(--muted);
    white-space: nowrap;
  }

  .live-foot i {
    width: 1rem;
    height: 1.5px;
    flex: none;
    background: rgba(15, 15, 14, 0.28);
  }

  .step-meta {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.35rem;
  }

  .reset-btn {
    min-height: 2.5rem;
    margin-left: -0.25rem;
    padding: 0.35rem 0.55rem;
    border-radius: 0.4rem;
    font-size: 0.8125rem;
    font-weight: 600;
    color: var(--paper);
    text-decoration: underline;
    text-underline-offset: 3px;
    text-decoration-color: rgba(244, 242, 236, 0.45);
    transition: color 220ms var(--ease-soft);
  }

  .reset-btn:hover {
    color: #fff;
    text-decoration-color: #fff;
  }

  @media (max-width: 1100px) {
    .res-body {
      flex-direction: column;
      align-items: stretch;
      gap: 0.6rem;
    }

    .res-action {
      width: 100%;
    }
  }

  @media (max-width: 900px) {
    .step {
      grid-template-columns: 1fr;
      row-gap: clamp(1.25rem, 3vh, 2rem);
    }

    .throughline.is-enhanced .throughline-seam {
      display: none;
    }

    .step-title {
      max-width: 16ch;
    }

    .step-text {
      max-width: 40ch;
    }

    .board {
      height: clamp(20rem, 48svh, 26rem);
    }

    .step-visual {
      justify-content: flex-start;
    }
  }

  @media (max-width: 720px) {
    .throughline-track {
      padding-block: 4.25rem;
    }

    .throughline.is-enhanced .throughline-pin {
      padding-top: calc(var(--header-h) + 0.9rem);
      padding-bottom: 1rem;
      gap: 0.6rem;
    }

    .throughline-head {
      align-items: flex-start;
      gap: 0.35rem 1rem;
    }

    .throughline-label {
      margin-bottom: 0.3rem;
      font-size: 0.95rem;
    }

    .throughline-title {
      font-size: clamp(1.45rem, 6.4vw, 1.8rem);
      max-width: 21ch;
    }

    .phase-nav {
      gap: 1rem;
      padding-bottom: 0;
    }

    .phase-btn {
      font-size: 0.78rem;
      min-height: 2.25rem;
    }

    .step-kicker {
      margin-bottom: 0.45rem;
      font-size: 0.95rem;
    }

    .step-title {
      font-size: clamp(1.5rem, 6.6vw, 1.95rem);
      max-width: 18ch;
    }

    .step-text {
      margin-top: 0.65rem;
      font-size: 0.92rem;
      line-height: 1.45;
      max-width: none;
    }

    .step-note {
      margin-top: 0.55rem;
      font-size: 0.92rem;
      max-width: none;
    }

    .step-meta {
      flex-direction: row;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.15rem 0.65rem;
    }

    .step-meta .step-note {
      margin-top: 0;
    }

    .reset-btn {
      min-height: 2.25rem;
      margin-left: 0;
      padding: 0.25rem 0.15rem;
    }

    .board {
      height: clamp(19rem, 46svh, 25rem);
      border-radius: 1.1rem;
    }

    .board--live {
      height: auto;
    }

    .sketch {
      left: 4%;
      right: 4%;
      top: 11%;
      bottom: 8%;
      transform: rotate(-0.8deg);
    }

    .sketch-side {
      width: 18%;
      padding: 0.75rem 0.55rem;
    }

    .sketch-main {
      padding: 0.7rem 0.65rem;
      gap: 0.5rem;
    }

    .sk-card {
      padding: 0.45rem 0.5rem;
      gap: 0.45rem;
    }

    .sk-avatar {
      width: 1.25rem;
      height: 1.25rem;
    }

    .sk-pill {
      width: 2.4rem;
      height: 1.1rem;
    }

    .sk-flow {
      font-size: 0.6rem;
      gap: 0.25rem;
    }

    .sk-flow span:last-child {
      display: none;
    }

    .sk-flow i:last-of-type {
      display: none;
    }

    .sticky {
      padding: 0.55rem 0.65rem;
      font-size: 0.88rem;
      line-height: 1.15;
    }

    .sticky--peach {
      top: 12%;
      right: 3%;
      width: 42%;
    }

    .sticky--peri {
      left: 3%;
      bottom: 7%;
      width: 40%;
    }

    .sticky--paper {
      right: 3%;
      bottom: 4%;
      width: 38%;
    }

    .board--build {
      flex-direction: column;
    }

    .code-pane {
      flex: 1.12;
    }

    .pane-bar {
      padding: 0.55rem 0.85rem;
    }

    .code {
      padding: 0.7rem 0.85rem 0.75rem;
      font-size: 0.68rem;
      line-height: 1.48;
    }

    .inspect-pane {
      flex: 0.88;
      display: grid;
      grid-template-columns: 1fr 1.05fr;
      grid-template-rows: auto 1fr;
      gap: 0.5rem 0.85rem;
      padding: 0.75rem 0.85rem;
    }

    .inspect-head {
      grid-column: 1 / -1;
      margin-bottom: -0.15rem;
    }

    .inspect-title {
      font-size: 0.72rem;
    }

    .inspect-chip {
      font-size: 0.58rem;
      padding: 0.22rem 0.45rem;
    }

    .swatch-list {
      grid-template-columns: 1fr;
      gap: 0.28rem;
    }

    .swatch {
      grid-template-columns: 0.55rem minmax(0, 1fr) auto;
      column-gap: 0.35rem;
      font-size: 0.64rem;
    }

    .swatch i {
      width: 0.55rem;
      height: 0.55rem;
      grid-row: auto;
    }

    .swatch code {
      font-size: 0.56rem;
    }

    .specimen {
      margin-top: 0;
      padding-top: 0;
      border-top: 0;
    }

    .specimen-kicker {
      font-size: 0.6rem;
    }

    .specimen-type {
      font-size: 1.05rem;
    }

    .specimen-body {
      font-size: 0.64rem;
      margin-top: 0.25rem;
    }

    .space-row {
      display: none;
    }

    .live-board {
      padding: 0.85rem;
      border-radius: 1.1rem;
    }

    .live-head {
      align-items: center;
      margin-bottom: 0.65rem;
    }

    .live-kicker {
      display: none;
    }

    .live-title {
      font-size: 1.45rem;
    }

    .live-count {
      font-size: 0.75rem;
    }

    .resident {
      padding: 0.7rem 0.75rem;
      border-radius: 0.9rem;
    }

    .res-avatar {
      width: 2.1rem;
      height: 2.1rem;
      font-size: 0.85rem;
    }

    .res-name {
      font-size: 0.92rem;
    }

    .res-meta {
      font-size: 0.7rem;
    }

    .pill {
      font-size: 0.67rem;
      padding: 0.24rem 0.45rem;
    }

    .res-body {
      margin-top: 0.55rem;
      gap: 0.55rem;
    }

    .res-note {
      font-size: 0.79rem;
      line-height: 1.38;
    }

    .res-action {
      min-height: 2.5rem;
      padding: 0.5rem 0.85rem;
      font-size: 0.78rem;
    }

    .live-foot {
      display: none;
    }
  }

</style>
