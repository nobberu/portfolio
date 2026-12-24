// @ts-check
import { defineConfig } from "astro/config";
import svelte from "@astrojs/svelte";
import sitemap from "@astrojs/sitemap";

const site = process.env.SITE_URL ?? "https://nobberu.me";

// https://astro.build/config
export default defineConfig({
  site,
  output: "static",
  integrations: [svelte(), sitemap()],
  build: {
    inlineStylesheets: "auto",
  },
});
