import type { WorkImageKey } from "./images";

export type Discipline = "product" | "frontend" | "brand";

export type ProjectStatus = "shipped" | "ongoing";

export type Project = {
  slug: string;
  title: string;
  tagline: string;
  role: string;
  year: string;
  status: ProjectStatus;
  disciplines: Discipline[];
  stack: string[];
  coverKey: WorkImageKey;
  coverAlt: string;
  coverFit: "cover" | "contain";
  coverPosition?: string;
  tone: string;
  caseStudy: boolean;
  url: string;
  linkKind: "repo" | "live";
  /** Position in the home-page edit. Kabarin has its own spotlight and is left out of this grid. */
  homeOrder?: number;
};

export const disciplineLabels: Record<Discipline, string> = {
  product: "Product",
  frontend: "Frontend",
  brand: "Brand & web",
};

export const projects: Project[] = [
  {
    slug: "kabarin",
    title: "Kabarin",
    tagline: "Community elderly care, coordinated through WhatsApp.",
    role: "UI/UX contributor & frontend",
    year: "2026",
    status: "shipped",
    disciplines: ["product", "frontend"],
    stack: ["Astro", "Svelte 5", "Hono", "PostgreSQL"],
    coverKey: "kabarin-landing",
    coverAlt:
      "Kabarin landing page with the headline Menjaga Lansia Bersama, Dari Tingkat RT Hingga Keluarga",
    coverFit: "cover",
    coverPosition: "50% 0%",
    tone: "#f3f4f8",
    caseStudy: true,
    url: "https://github.com/Atherizz/kabarin",
    linkKind: "repo",
  },
  {
    slug: "skiff",
    title: "Skiff",
    tagline: "A quiet glass note that lives on your desktop.",
    role: "Design & development",
    year: "2026",
    status: "ongoing",
    disciplines: ["product", "frontend"],
    stack: ["Rust", "Slint", "Skia"],
    coverKey: "skiff-desktop",
    coverAlt: "Three Skiff glass note cards in Sky, Rose and Amber on a soft desktop gradient",
    coverFit: "cover",
    tone: "#dbe6ef",
    caseStudy: true,
    url: "https://github.com/nobberu/Skiff",
    linkKind: "repo",
    homeOrder: 1,
  },
  {
    slug: "jti-connect",
    title: "JTI Connect",
    tagline: "One member platform for WRI's teams, projects and competitions.",
    role: "Sole designer & frontend, WRI",
    year: "2026",
    status: "shipped",
    disciplines: ["product", "frontend"],
    stack: ["Astro", "React", "Hono", "Cloudflare Workers"],
    coverKey: "jti-connect",
    coverAlt: "JTI Connect competition discovery dashboard with a Join Competition sticker",
    coverFit: "contain",
    tone: "#fce4cf",
    caseStudy: false,
    url: "https://github.com/wrideveloper/jti-connect",
    linkKind: "repo",
    homeOrder: 2,
  },
  {
    slug: "punyasiapa",
    title: "PunyaSiapa",
    tagline: "A lost-and-found forum for the Polinema campus.",
    role: "Project manager & frontend",
    year: "2026",
    status: "shipped",
    disciplines: ["product", "frontend"],
    stack: ["Native PHP", "Vanilla JS", "PostgreSQL"],
    coverKey: "punyasiapa-listings",
    coverAlt: "PunyaSiapa Ditemukan listings page with four found-item cards",
    coverFit: "cover",
    coverPosition: "50% 42%",
    tone: "#eff5fe",
    caseStudy: true,
    url: "https://github.com/nobberu/PunyaSiapa",
    linkKind: "repo",
    homeOrder: 3,
  },
  {
    slug: "samira-travel",
    title: "Samira Travel",
    tagline: "An image-led home for an Umrah travel operator.",
    role: "Main frontend & UI/UX, tampak.dev",
    year: "2026",
    status: "shipped",
    disciplines: ["frontend", "brand"],
    stack: ["Astro", "GSAP", "Cloudflare"],
    coverKey: "samira-home",
    coverAlt:
      "Samira Travel homepage with the headline Menuju Baitullah framed by cyan botanical line art",
    coverFit: "cover",
    coverPosition: "50% 0%",
    tone: "#f7fafc",
    caseStudy: false,
    url: "https://github.com/tampak-dev/UmrohSamiraKediri",
    linkKind: "repo",
    homeOrder: 4,
  },
  {
    slug: "smilework",
    title: "Smilework.id",
    tagline: "An interior and lighting studio's site, led by installation photography.",
    role: "Main frontend & UI/UX, tampak.dev",
    year: "2026",
    status: "shipped",
    disciplines: ["frontend", "brand"],
    stack: ["GSAP", "Lenis", "CSS"],
    coverKey: "smilework-home",
    coverAlt:
      "Smilework.id homepage reading “Where expertise meet elegance results” beside a lit building facade",
    coverFit: "cover",
    coverPosition: "25% 50%",
    tone: "#5a0a32",
    caseStudy: false,
    url: "https://smilework.id/",
    linkKind: "live",
  },
  {
    slug: "wridev",
    title: "Wridev.id",
    tagline: "Workshop Riset Informatika's community site for talent, research and articles.",
    role: "Frontend contributor",
    year: "2026",
    status: "shipped",
    disciplines: ["frontend", "brand"],
    stack: ["Astro", "Tailwind CSS", "Svelte"],
    coverKey: "wridev-home",
    coverAlt:
      "Workshop Riset Informatika homepage with the headline Explore Knowledge, Unlock Potential, Shine",
    coverFit: "cover",
    coverPosition: "50% 35%",
    tone: "#f7f9fc",
    caseStudy: false,
    url: "https://wridev.id/en/",
    linkKind: "live",
    homeOrder: 5,
  },
];

export const projectBySlug = (slug: string) => projects.find((project) => project.slug === slug);

export const homeProjects = projects
  .filter((project) => project.homeOrder !== undefined)
  .sort((a, b) => (a.homeOrder ?? 0) - (b.homeOrder ?? 0));

export const disciplineCounts = (): Record<"all" | Discipline, number> => ({
  all: projects.length,
  product: projects.filter((project) => project.disciplines.includes("product")).length,
  frontend: projects.filter((project) => project.disciplines.includes("frontend")).length,
  brand: projects.filter((project) => project.disciplines.includes("brand")).length,
});
