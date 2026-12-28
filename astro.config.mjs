// @ts-check
import { defineConfig } from "astro/config";

// The username is hardcoded only here, in src/config/site.ts and in the profile data.
export default defineConfig({
  site: "https://528465j.github.io",
  base: "/",
  // Astro 7 drops the line break between two words that sit in separate elements. This keeps it.
  compressHTML: true,
  // The role was renamed on the site; links to the old address still work.
  redirects: {
    "/experience/telstra-assistant-manager/": "/experience/telstra-senior-consultant/",
  },
});
