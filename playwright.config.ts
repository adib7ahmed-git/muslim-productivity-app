import { defineConfig, devices } from "@playwright/test";

/**
 * Uses the production build against a local Supabase, never the live project: real sign-up
 * emails, real sessions and the real database rules. See "Tests" in README.md.
 */
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
if (!/^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(url)) throw new Error("Start a local Supabase and set NEXT_PUBLIC_SUPABASE_URL to it. These tests create and delete accounts.");

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  workers: process.env.CI ? 2 : 3,
  timeout: 45_000,
  expect: { timeout: 8_000 },
  use: {
    baseURL: "http://localhost:3000",
    trace: "retain-on-failure",
    // The offline page is tested on its own; elsewhere it would only hide failed requests.
    serviceWorkers: "block",
    launchOptions: { executablePath: process.env.CHROME_PATH },
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "phone", use: { ...devices["Pixel 7"] }, grep: /@phone/ },
    // Some faults show only in Safari's engine.
    ...(process.env.CI ? [{ name: "iphone", use: { ...devices["iPhone 15"] }, grep: /@phone/, testMatch: /circles/ }] : []),
  ],
  webServer: { command: "npm run build && npm start", url: "http://localhost:3000", reuseExistingServer: !process.env.CI, timeout: 180_000 },
});
