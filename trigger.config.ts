import { defineConfig } from "@trigger.dev/sdk";
import { additionalFiles } from "@trigger.dev/build/extensions/core";
import { adTemplates } from "./lib/video/ads";

export default defineConfig({
  project: "proj_irlacxkyvtvwpifnfppm",
  dirs: ["./trigger"],
  runtime: "node-24",
  maxDuration: 3600,
  // Local runs read from the project root. Ship the same template paths to hosted workers.
  build: {
    extensions: [
      additionalFiles({
        files: Object.values(adTemplates).map(
          ({ image }) => `public/media/${image}.webp`,
        ),
      }),
    ],
  },
});
