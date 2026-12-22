import { defineConfig } from "@playwright/test";
const baseURL = "http://127.0.0.1:3272";
export default defineConfig({
  testDir: "tests",
  workers: 1,
  timeout: 60000,
  expect: { timeout: 10000 },
  use: {
    baseURL,
    channel: process.env.PLAYWRIGHT_CHANNEL,
    viewport: { width: 1440, height: 960 },
    reducedMotion: "reduce",
  },
  webServer: {
    command: "node node_modules/next/dist/bin/next dev -H 127.0.0.1 -p 3272",
    url: baseURL,
    reuseExistingServer: false,
  },
});
