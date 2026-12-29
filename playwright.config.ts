import { defineConfig, devices } from '@playwright/test';

const port = 5199;
const spikesPort = 5198;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.01 } },
  use: {
    baseURL: `http://localhost:${port}`,
    trace: 'on-first-retry',
    viewport: { width: 1400, height: 900 },
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1400, height: 900 } } }],
  webServer: [
    {
      command: `pnpm --filter docs exec vite build && pnpm --filter docs exec vite preview --port ${port} --strictPort`,
      url: `http://localhost:${port}`,
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
    },
    {
      // The Phase 1 spike pages (e2e/spikes), which never ship with the site.
      command: `pnpm --filter docs build:spikes && pnpm --filter docs exec vite preview spikes --outDir ../dist-spikes --port ${spikesPort} --strictPort`,
      url: `http://localhost:${spikesPort}/table.html`,
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
    },
  ],
});
