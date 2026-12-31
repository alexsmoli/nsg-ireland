import { defineConfig } from "astro/config";
import tailwind from "@astrojs/tailwind";
import react from "@astrojs/react";
import remarkToc from "remark-toc";
import remarkCollapse from "remark-collapse";
import sitemap from "@astrojs/sitemap";
import { SITE } from "./src/config";

// https://astro.build/config
export default defineConfig({
  site: SITE.website,
  trailingSlash: "ignore",
  redirects: {
    // Old address of the Dark Skies Ireland page
    "/dark-sky-reserve": "/dark-skies-ireland/",
  },
  integrations: [
    tailwind({
      applyBaseStyles: false,
    }),
    react(),
    // The Instagram studio is an internal tool
    sitemap({ filter: page => !page.includes("/studio/") }),
  ],
  markdown: {
    remarkPlugins: [
      remarkToc,
      [
        remarkCollapse,
        {
          test: "Table of contents",
        },
      ],
    ],
    shikiConfig: {
      theme: "one-dark-pro",
      wrap: true,
    },
  },
  scopedStyleStrategy: "class",
});
