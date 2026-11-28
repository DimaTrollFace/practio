import { defineConfig, devices } from '@playwright/test';
import { nxE2EPreset } from '@nx/playwright/preset';
import { workspaceRoot } from '@nx/devkit';

const isCI = !!process.env['CI'];
// A fixed port, so a dev server already open on 4200 cannot answer this run.
const webServerAddress = isCI
  ? 'http://localhost:4300'
  : 'http://localhost:4299';

// For CI, you may want to set BASE_URL to the deployed application.
const baseURL = process.env['BASE_URL'] || webServerAddress;

// The Nx preset runs CI on one worker with two retries, which outlasts the
// job's time limit. Each worker seeds its own users, so tests run in parallel
// safely; GitHub's runners for public repositories have 4 CPUs.
const CI_WORKERS = 4;
const workers = isCI ? CI_WORKERS : undefined;
const retries = isCI ? 1 : 0;

const chromium = {
  name: 'chromium',
  use: { ...devices['Desktop Chrome'] },
};
const firefox = {
  name: 'firefox',
  use: { ...devices['Desktop Firefox'] },
};
const webkit = {
  name: 'webkit',
  use: { ...devices['Desktop Safari'] },
};
// CI runs Chromium only to stay fast; local runs cover all three browsers.
const projects = isCI ? [chromium] : [chromium, firefox, webkit];

/**
 * Read environment variables from file.
 * https://github.com/motdotla/dotenv
 */
// import 'dotenv/config';

/**
 * See https://playwright.dev/docs/test-configuration.
 *
 * Generated as a .mts file so Node forces ESM regardless of workspace
 * `type`. Playwright routes `.mts` through its ESM loader (dynamic import,
 * bypassing the pirates CJS-compile path), and Nx's native TS strip loads
 * `.mts` directly. Playwright's configLoader auto-discovers
 * `playwright.config.mts` via its extension list
 * (.ts/.js/.mts/.mjs/.cts/.cjs).
 */
export default defineConfig({
  ...nxE2EPreset(import.meta.dirname, { testDir: './src' }),
  workers,
  retries,
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    baseURL,
    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: 'on-first-retry',
  },
  webServer: [
    {
      command: 'node apps/api/dist/main.js',
      url: 'http://localhost:3099/api/docs',
      reuseExistingServer: false,
      timeout: 180_000,
      cwd: workspaceRoot,
      env: {
        ...process.env,
        DB_NAME: 'practio_e2e',
        PORT: '3099',
        // Every browser logs in from one IP; the per-email limit still holds.
        THROTTLE_IP_LIMIT: '1000',
      },
    },
    {
      command: isCI
        ? 'npx vite build && npx vite preview --port 4300 --strictPort'
        : 'npx vite --port 4299 --strictPort',
      url: webServerAddress,
      reuseExistingServer: false,
      timeout: 180_000,
      cwd: `${workspaceRoot}/apps/web`,
      env: {
        ...process.env,
        API_PORT: '3099',
      },
    },
  ],
  projects,
});
