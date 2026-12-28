import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT ?? 3200);

/**
 * Runs against a production build with its own database, so the development data is never touched.
 * Uses the Edge browser that ships with Windows; set E2E_CHANNEL=chrome (or "chromium") elsewhere.
 */
export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  workers: 2,
  forbidOnly: Boolean(process.env.CI),
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: process.env.E2E_CHANNEL ?? "msedge",
    locale: "fr-FR",
    timezoneId: "Africa/Tunis",
    trace: "retain-on-failure",
    actionTimeout: 10_000,
  },
  projects: [{ name: "desktop", use: { ...devices["Desktop Chrome"], channel: process.env.E2E_CHANNEL ?? "msedge" } }],
  // E2E_PORT: test a server that is already running, whatever its database.
  webServer: process.env.E2E_PORT ? undefined : {
    command: "npx tsx scripts/dev.ts --reset --start",
    url: `http://localhost:${PORT}/about`,
    env: { PORT: String(PORT), LOCAL_DB_PORT: "5546", LOCAL_DATA_DIR: ".data/e2e" },
    // Handy while writing tests: start the command above by hand once, then run with E2E_REUSE=1.
    reuseExistingServer: Boolean(process.env.E2E_REUSE),
    timeout: 90_000,
    gracefulShutdown: { signal: "SIGTERM", timeout: 5_000 },
  },
});
