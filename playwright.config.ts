import { defineConfig, devices } from '@playwright/test';

// Use the Chromium that is already installed on the machine; never run
// `playwright install` locally. @playwright/test is pinned to 1.63.0, whose
// browser revision (chromium 1243) matches /opt/pw-browsers. If the versions
// ever drift, set PW_CHROMIUM_PATH=/opt/pw-browsers/chromium to force the
// preinstalled binary. CI installs the matching browser itself.
const executablePath = process.env.PW_CHROMIUM_PATH;

const PORT = 4173;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}/permit-form/`,
    trace: 'off',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        ...(executablePath ? { launchOptions: { executablePath } } : {}),
      },
    },
  ],
  webServer: {
    command: `npm run build && npx vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}/permit-form/`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
