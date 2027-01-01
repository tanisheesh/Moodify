import { defineConfig, devices } from "@playwright/test";

// Not 3000 or 9002, so that the tests never reuse another running app.
const PORT = 9102;
const baseURL = process.env.BASE_URL ?? `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : 4,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "desktop-chromium",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1280, height: 800 },
      },
    },
    {
      name: "mobile-chromium",
      use: {
        ...devices["Pixel 7"],
        viewport: { width: 375, height: 812 },
      },
    },
  ],
  // Needs a production build first: pnpm run build
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: `pnpm run start -p ${PORT}`,
        url: baseURL,
        reuseExistingServer: false,
        timeout: 60_000,
        // Placeholders: the tests never reach Groq or Spotify.
        env: {
          GROQ_API_KEY: "e2e-placeholder",
          SPOTIFY_CLIENT_ID: "e2e-placeholder",
          SPOTIFY_CLIENT_SECRET: "e2e-placeholder",
          INDEXNOW_KEY: "",
        },
      },
});
