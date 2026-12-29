import { defineConfig, devices } from "@playwright/test";

const rawBaseURL = process.env.PLAYWRIGHT_BASE_URL;
if (!rawBaseURL) {
  throw new Error(
    "PLAYWRIGHT_BASE_URL is required; set it to a Vercel preview URL. Production smoke runs are blocked.",
  );
}

let baseURL: URL;
try {
  baseURL = new URL(rawBaseURL);
} catch {
  throw new Error("PLAYWRIGHT_BASE_URL must be an absolute Vercel preview URL.");
}

if (baseURL.protocol !== "https:") {
  throw new Error("PLAYWRIGHT_BASE_URL must use HTTPS for Vercel preview testing.");
}

if (!baseURL.hostname.endsWith(".vercel.app")) {
  throw new Error("PLAYWRIGHT_BASE_URL must point to a Vercel preview deployment.");
}

const productionHosts = new Set(["mtg-tracker-manus-current.vercel.app"]);
if (productionHosts.has(baseURL.hostname.toLowerCase())) {
  throw new Error(
    `Refusing to run smoke tests against the production host ${baseURL.hostname}. Use a Vercel preview URL.`,
  );
}

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: baseURL.toString(),
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
