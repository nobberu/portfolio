<script lang="ts">
  import { onMount, tick } from "svelte";
  import { gsap } from "../scripts/gsap";

  type Discipline = "product" | "frontend" | "brand";
  type Filter = "all" | Discipline;
  type View = "grid" | "index";

  type ExplorerCover = {
    src: string;
    srcset: string;
    width: number;
    height: number;
    alt: string;
    fit: "cover" | "contain";
    position: string;
    tone: string;
  };

  type ExplorerProject = {
    slug: string;
    title: string;
    tagline: string;
    role: string;
    year: string;
    status: "shipped" | "ongoing";
    disciplines: Discipline[];
    stack: string[];
    caseStudy: boolean;
    linkKind: "repo" | "live";
    href: string;
    external: boolean;
    cover: ExplorerCover;
  };

  type Props = {
    projects: ExplorerProject[];
    labels: Record<Discipline, string>;
    counts: Record<Filter, number>;
  };

  let { projects, labels, counts }: Props = $props();

  let ready = $state(false);
  let view = $state<View>("index");
  let discipline = $state<Filter>("all");
  let root: HTMLElement | undefined = $state();

  const filters: Filter[] = ["all", "product", "frontend", "brand"];
  const filterLabel = (filter: Filter) => (filter === "all" ? "All" : labels[filter]);
  const kindLabel = (project: ExplorerProject) =>
    project.caseStudy ? "Case study" : project.linkKind === "live" ? "Live site" : "Repository";
  const linkNoun = (project: ExplorerProject) => (project.linkKind === "live" ? "live site" : "repository");

  const visible = $derived(
    discipline === "all" ? projects : projects.filter((project) => project.disciplines.includes(discipline)),
  );

  const status = $derived(
    discipline === "all"
      ? `Showing all ${visible.length} projects`
      : `Showing ${visible.length} ${labels[discipline].toLowerCase()} ${visible.length === 1 ? "project" : "projects"}`,
  );

  function writeUrl() {
    const url = new URL(window.location.href);
    if (discipline === "all") url.searchParams.delete("discipline");
    else url.searchParams.set("discipline", discipline);
    if (view === "index") url.searchParams.delete("view");
    else url.searchParams.set("view", view);
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  }

  function setDiscipline(next: Filter) {
    discipline = next;
    writeUrl();
  }

  function setView(next: View) {
    view = next;
    writeUrl();
  }

  function animateExplorer() {
    if (!root || !document.documentElement.classList.contains("motion")) return;
    const items = gsap.utils.toArray<HTMLElement>(".card, .index-row", root);
    if (!items.length) return;

    const grid = view === "grid";
    gsap.fromTo(
      items,
      { opacity: 0, y: grid ? 28 : 16 },
      {
        opacity: 1,
        y: 0,
        duration: grid ? 0.8 : 0.55,
        ease: "power3.out",
        stagger: grid ? 0.08 : 0.045,
        overwrite: true,
        clearProps: "transform",
      },
    );
  }

  function applyFromLocation() {
    const params = new URLSearchParams(window.location.search);
    const nextDiscipline = params.get("discipline");
    const nextView = params.get("view");
    discipline =
      nextDiscipline === "all" || (nextDiscipline && filters.includes(nextDiscipline as Filter))
        ? (nextDiscipline as Filter)
        : "all";
    view = nextView === "grid" ? "grid" : "index";
  }

  $effect(() => {
    if (!ready) return;
    discipline;
    view;

    let cancelled = false;
    tick().then(() => {
      if (!cancelled) animateExplorer();
    });

    return () => {
      cancelled = true;
    };
  });

  onMount(() => {
    applyFromLocation();
    ready = true;

    const onPopState = () => applyFromLocation();
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotionChange = () => {
      if (!root) return;
      if (motionQuery.matches) {
        gsap.set(root.querySelectorAll(".card, .index-row"), { clearProps: "opacity,transform" });
      } else {
        tick().then(animateExplorer);
      }
    };

    window.addEventListener("popstate", onPopState);
    motionQuery.addEventListener?.("change", onMotionChange);
    return () => {
      window.removeEventListener("popstate", onPopState);
      motionQuery.removeEventListener?.("change", onMotionChange);
    };
  });
</script>

<section class="explorer" aria-label="Project explorer" data-ready={ready} bind:this={root}>
  <div class="explorer-top">
    <div class="toolbar" class:toolbar--ready={ready}>
      <div class="filters" role="group" aria-label="Filter projects by discipline">
        {#each filters as filter (filter)}
          <button
            type="button"
            class="filter"
            class:filter--active={discipline === filter}
            aria-pressed={discipline === filter}
            onclick={() => setDiscipline(filter)}
          >
            {filterLabel(filter)}
            <span class="filter__count">{counts[filter]}</span>
          </button>
        {/each}
      </div>

      <div class="views" role="group" aria-label="Choose project layout">
        <button
          type="button"
          class="view"
          class:view--active={view === "grid"}
          aria-pressed={view === "grid"}
          onclick={() => setView("grid")}
        >
          Grid
        </button>
        <button
          type="button"
          class="view"
          class:view--active={view === "index"}
          aria-pressed={view === "index"}
          onclick={() => setView("index")}
        >
          Index
        </button>
      </div>
    </div>
  </div>

  <p class="sr-only" aria-live="polite">{status}</p>

  {#key `${discipline}-${view}`}
    {#if view === "grid"}
      <div class="grid" class:grid--single={visible.length === 1}>
        {#each visible as project, index (project.slug)}
          <article class={`card slot-${index % 6}`} id={`project-${project.slug}`}>
            <a
              class="card__link"
              href={project.href}
              target={project.external ? "_blank" : undefined}
              rel={project.external ? "noopener noreferrer" : undefined}
              aria-label={`${project.title} — ${project.tagline}${project.external ? ` (opens the ${linkNoun(project)} in a new tab)` : " — read the case study"}`}
            >
              <div
                class="card__media"
                class:card__media--contain={project.cover.fit === "contain"}
                style={`--tone:${project.cover.tone}; --fit:${project.cover.fit}; --pos:${project.cover.position}`}
              >
                <img
                  src={project.cover.src}
                  srcset={project.cover.srcset}
                  sizes="(max-width: 760px) calc(100vw - 2.5rem), (max-width: 1100px) 50vw, 720px"
                  width={project.cover.width}
                  height={project.cover.height}
                  alt={project.cover.alt}
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <div class="card__body">
                <div class="card__main">
                  <h2 class="card__title">
                    {project.title}
                    <span class="card__arrow" aria-hidden="true">↗</span>
                  </h2>
                  <p class="card__tagline">{project.tagline}</p>
                </div>
                <p class="card__meta">
                  <span>{project.role}</span>
                  <span>{project.stack.slice(0, 2).join(" · ")} · {project.year}</span>
                  <span class="card__kind">
                    {kindLabel(project)}{project.status === "ongoing" ? " · Ongoing" : ""}
                  </span>
                </p>
              </div>
            </a>
          </article>
        {/each}
      </div>
    {:else}
      <ol class="index-list">
        {#each visible as project, index (project.slug)}
          <li id={`project-${project.slug}`} class="index-row" style={`--delay:${index * 40}ms`}>
            <a
              class="index-link"
              href={project.href}
              target={project.external ? "_blank" : undefined}
              rel={project.external ? "noopener noreferrer" : undefined}
              aria-label={`${project.title} — ${project.tagline}${project.external ? ` (opens the ${linkNoun(project)} in a new tab)` : " — read the case study"}`}
              data-work-preview
              data-preview-id={project.slug}
              data-preview-src={project.cover.src}
              data-preview-pos={project.cover.position}
              data-preview-fit={project.cover.fit}
            >
              <span class="index-title">
                {project.title}
                <span class="index-arrow" aria-hidden="true">↗</span>
              </span>
              <span class="index-meta">{project.disciplines.map((item) => labels[item]).join(" · ")}</span>
              <span class="index-role">{project.role}</span>
              <span class="index-year">{project.year}{project.status === "ongoing" ? " · Ongoing" : ""}</span>
            </a>
          </li>
        {/each}
      </ol>
    {/if}
  {/key}
</section>

<style>
  .explorer {
    padding-bottom: clamp(5.5rem, 9vw, 9rem);
  }

  .explorer-top {
    min-height: 3.5rem;
    margin-bottom: clamp(2rem, 4vw, 3.5rem);
  }

  .toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem 2rem;
    flex-wrap: wrap;
    opacity: 0;
    visibility: hidden;
    transition: opacity 320ms var(--ease-soft), visibility 320ms;
  }

  .toolbar--ready {
    opacity: 1;
    visibility: visible;
  }

  .filters {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem 0.25rem;
    margin-left: -0.9rem;
  }

  .filter {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    min-height: 3rem;
    min-width: 3rem;
    padding: 0.6rem 1rem;
    border-radius: 999px;
    font-size: 0.9rem;
    font-weight: 550;
    letter-spacing: -0.012em;
    color: var(--ink-soft);
    transition: background-color 220ms var(--ease-soft), color 220ms var(--ease-soft);
  }

  .filter:hover {
    background: var(--paper-soft);
    color: var(--ink);
  }

  .filter--active,
  .filter--active:hover {
    background: var(--ink);
    color: var(--paper);
  }

  .filter__count {
    font-size: 0.7rem;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
    opacity: 0.58;
    transform: translateY(-0.18em);
  }

  .views {
    display: inline-flex;
    padding: 0.1875rem;
    border-radius: 999px;
    background: var(--paper-soft);
    box-shadow: inset 0 0 0 1px var(--line);
  }

  .view {
    min-height: 2.4rem;
    padding: 0.45rem 1rem;
    border-radius: 999px;
    font-size: 0.85rem;
    font-weight: 600;
    letter-spacing: -0.01em;
    color: var(--ink-soft);
    transition: background-color 240ms var(--ease-soft), color 240ms var(--ease-soft);
  }

  .view:hover {
    color: var(--ink);
  }

  .view--active,
  .view--active:hover {
    background: var(--ink);
    color: var(--paper);
  }

  .grid {
    display: grid;
    grid-template-columns: repeat(12, minmax(0, 1fr));
    column-gap: clamp(1.5rem, 3.2vw, 3.5rem);
    row-gap: clamp(3.25rem, 6vw, 6rem);
    align-items: start;
  }

  .card {
    min-width: 0;
  }

  .slot-0 {
    grid-column: span 7;
    --ratio: 16 / 11;
  }

  .slot-1 {
    grid-column: span 5;
    margin-top: clamp(2rem, 5.5vw, 5.25rem);
    --ratio: 4 / 3;
  }

  .slot-2 {
    grid-column: span 5;
    --ratio: 4 / 3;
  }

  .slot-3 {
    grid-column: span 7;
    margin-top: clamp(1.5rem, 4.5vw, 4.25rem);
    --ratio: 16 / 10;
  }

  .slot-4 {
    grid-column: span 7;
    --ratio: 16 / 11;
  }

  .slot-5 {
    grid-column: span 5;
    margin-top: clamp(1.5rem, 4.5vw, 4.25rem);
    --ratio: 4 / 3;
  }

  .grid--single {
    grid-template-columns: minmax(0, 1fr);
  }

  .grid--single .card {
    grid-column: 1;
    justify-self: center;
    width: 100%;
    max-width: 56rem;
    margin-top: 0;
    --ratio: 16 / 10;
  }

  .card__link {
    display: block;
  }

  .card__media {
    position: relative;
    aspect-ratio: var(--ratio, 4 / 3);
    border-radius: var(--radius-frame);
    background: var(--tone);
    box-shadow: var(--shadow-frame);
    overflow: hidden;
    isolation: isolate;
    transform: translateZ(0);
    transition: transform 620ms var(--ease), box-shadow 620ms var(--ease);
  }

  .card__link:hover .card__media,
  .card__link:focus-visible .card__media {
    transform: translateY(-5px);
    box-shadow: var(--shadow-frame-lift);
  }

  .card__media img {
    width: 100%;
    height: 100%;
    object-fit: var(--fit, cover);
    object-position: var(--pos, 50% 50%);
    transition: transform 900ms var(--ease);
  }

  .card__media--contain img {
    padding: 8% 7% 7%;
  }

  .card__link:hover .card__media img,
  .card__link:focus-visible .card__media img {
    transform: scale(1.032);
  }

  .card__body {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 1rem 2rem;
    padding-top: 1.3rem;
  }

  .card__main {
    min-width: 0;
  }

  .card__title {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    font-size: clamp(1.5rem, 2.15vw, 2.1rem);
    line-height: 1.02;
    letter-spacing: -0.042em;
    font-weight: 600;
    transition: color 220ms var(--ease-soft);
  }

  .card__arrow {
    display: inline-block;
    font-size: 0.82em;
    line-height: 1;
    opacity: 0.36;
    transform: translate(-0.2rem, 0.2rem);
    transition: transform 460ms var(--ease), opacity 260ms var(--ease-soft);
  }

  .card__link:hover .card__title,
  .card__link:focus-visible .card__title {
    color: var(--accent);
  }

  .card__link:hover .card__arrow,
  .card__link:focus-visible .card__arrow {
    opacity: 1;
    transform: translate(0, 0);
  }

  .card__tagline {
    margin-top: 0.55rem;
    font-size: 1rem;
    line-height: 1.46;
    color: var(--ink-soft);
    max-width: 38ch;
  }

  .card__meta {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 0.14rem;
    flex: none;
    padding-top: 0.35rem;
    text-align: right;
    font-size: 0.78rem;
    line-height: 1.45;
    color: var(--muted);
    letter-spacing: 0.005em;
  }

  .card__kind {
    margin-top: 0.28rem;
    font-family: var(--font-serif);
    font-style: italic;
    font-weight: 400;
    font-size: 1.02rem;
    line-height: 1.15;
    letter-spacing: 0;
    color: var(--ink);
  }

  .index-list {
    margin: 0;
    list-style: none;
  }

  .index-row {
    border-top: 1px solid var(--line);
    scroll-margin-top: calc(var(--header-h) + 1.5rem);
  }

  .index-row:last-child {
    border-bottom: 1px solid var(--line);
  }

  .index-link {
    display: grid;
    grid-template-columns: minmax(0, 1.45fr) minmax(0, 0.75fr) minmax(0, 1fr) 6.5rem;
    align-items: center;
    gap: 1.5rem;
    padding: 1.5rem 0.35rem;
    border-radius: 1rem;
    transition: background-color 220ms var(--ease-soft), padding 360ms var(--ease);
  }

  .index-link:hover {
    padding-left: 0.85rem;
    padding-right: 0.85rem;
    background: var(--paper-soft);
  }

  .index-title {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    font-size: clamp(1.75rem, 3.2vw, 3rem);
    font-weight: 620;
    letter-spacing: -0.05em;
    line-height: 1;
    transition: color 220ms var(--ease-soft);
  }

  .index-arrow {
    font-size: 0.72em;
    opacity: 0.32;
    transform: translate(-0.2rem, 0.15rem);
    transition: transform 420ms var(--ease), opacity 220ms var(--ease-soft);
  }

  .index-link:hover .index-title {
    color: var(--accent);
  }

  .index-link:hover .index-arrow {
    opacity: 1;
    transform: translate(0, 0);
  }

  .index-meta,
  .index-role {
    font-size: 0.9rem;
    line-height: 1.4;
    color: var(--ink-soft);
  }

  .index-meta {
    font-family: var(--font-serif);
    font-style: italic;
    font-size: 1.075rem;
    letter-spacing: 0;
    color: var(--muted);
  }

  .index-year {
    font-size: 0.9rem;
    color: var(--muted);
    text-align: right;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }

  @media (max-width: 900px) {
    .grid {
      grid-template-columns: 1fr;
      row-gap: 3.25rem;
    }

    .card {
      grid-column: 1 !important;
      margin-top: 0 !important;
    }

    .slot-0,
    .slot-1 {
      --ratio: 16 / 11;
    }

    .slot-2,
    .slot-3,
    .slot-4,
    .slot-5 {
      --ratio: 16 / 10;
    }

    .index-link {
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 0.4rem 1rem;
      padding-block: 1.25rem;
    }

    .index-year {
      grid-column: 2;
      grid-row: 1;
    }

    .index-meta {
      grid-column: 1;
      grid-row: 2;
    }

    .index-role {
      grid-column: 1 / -1;
      grid-row: 3;
    }
  }

  @media (max-width: 620px) {
    .card__body {
      flex-direction: column;
      gap: 0.65rem;
    }

    .card__meta {
      flex-direction: row;
      flex-wrap: wrap;
      align-items: flex-start;
      gap: 0.2rem 0.75rem;
      padding-top: 0;
      text-align: left;
    }

    .card__meta span + span::before {
      content: "·";
      margin-right: 0.75rem;
      color: var(--muted);
    }

    .card__kind {
      margin-top: 0;
    }

    .filters {
      margin-left: -0.5rem;
      gap: 0.25rem;
    }

    .filter {
      padding-inline: 0.8rem;
      min-height: 3rem;
      min-width: 3rem;
    }

    .toolbar {
      align-items: flex-start;
    }
  }

  :global(html.motion) .card,
  :global(html.motion) .index-row {
    opacity: 0;
  }
</style>
