import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:3187";
export default defineConfig({
  testDir: "./e2e",
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    channel: process.env.PLAYWRIGHT_CHANNEL,
  },
  webServer: {
    command: "node apps/api/dist/main.js",
    env: {
      PORT: "3187",
      HOST: "127.0.0.1",
      WEB_ROOT: "apps/web/dist",
    },
    url: baseURL + "/api/health",
  },
});
