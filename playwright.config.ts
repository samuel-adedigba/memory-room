import { defineConfig, devices } from "@playwright/test";

/**
 * Critical-path E2E tests. These require a running dev server pointed at a
 * real (or test) MongoDB Atlas cluster and Cloudinary account — set
 * PLAYWRIGHT_BASE_URL or rely on the default localhost:3000, and make sure
 * `.env.local` is configured before running `pnpm test:e2e`.
 */
export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 30_000,
  fullyParallel: false,
  retries: 0,
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3000",
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
