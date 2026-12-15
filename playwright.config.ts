import { defineConfig } from "@playwright/test";

/* End-to-end tests of the landing page, run with `npm run test:e2e`.

   They build the site and serve that build on a port of their own, so they
   test what would be published, not the dev server. They use the Chrome
   already on this machine. Nothing here writes anywhere: the page is static,
   and every test starts from a fresh browser profile. */
const PORT = 4527;

export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/*.e2e.ts",
  fullyParallel: true,
  // Three at a time. The page is heavy to draw without a graphics card (a
  // blurred bar, glass, a full-screen grain), and the default of five browsers
  // at once left each waiting on the others: tests took three times as long
  // apiece and now and then ran past their time limit. Measured on this
  // machine, three finish the suite sooner than five.
  workers: 3,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [["list"], ["json", { outputFile: "e2e/.results/results.json" }]],
  outputDir: "e2e/.results/artifacts",
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    channel: "chrome",
    viewport: { width: 1440, height: 900 },
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  webServer: {
    // Astro keeps one preview server of its own per project and refuses a
    // second, so the built folder is served by Vite's plain static server.
    command: `npx astro build && npx vite preview --outDir dist --port ${PORT} --strictPort --host 127.0.0.1`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
