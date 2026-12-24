import { defineConfig } from "void/config";

export default defineConfig({
  inference: {
    appType: "static",
    outputDir: "dist",
  },
  worker: {
    compatibility_date: "2026-12-24",
  },
  cloudflare: {
    name: "nobberu",
    account_id: "2bd2772cef56ec28599f241b9268d641",
  },
});
