// @ts-check
import { defineConfig } from "astro/config";
import svelte from "@astrojs/svelte";
import sitemap from "@astrojs/sitemap";

// https://astro.build/config
export default defineConfig({
  site: "https://nobberu.void.app",
  output: "static",
  integrations: [svelte(), sitemap()],
  build: {
    inlineStylesheets: "auto",
  },
});
