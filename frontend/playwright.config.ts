import { defineConfig } from "@playwright/test";

const site = "http://127.0.0.1:38742";
const api = "http://127.0.0.1:38741";

export default defineConfig({
  testDir: "./tests/browser",
  workers: 1,
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    { name: "firefox", use: { browserName: "firefox" } },
    { name: "webkit", use: { browserName: "webkit" } },
  ],
  use: { baseURL: site, trace: "retain-on-failure" },
  webServer: [
    { command: "node tests/browser/api.mjs", url: api, reuseExistingServer: false },
    {
      command: "node tests/browser/build.mjs",
      url: site,
      env: { NEXT_PUBLIC_API_URL: api, NEXT_PUBLIC_SITE_URL: site },
      timeout: 180000,
      gracefulShutdown: { signal: "SIGTERM", timeout: 5000 },
      reuseExistingServer: false,
    },
  ],
});
