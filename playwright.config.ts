// Vor allem anderen: „heute“ in Node (quickRange/todayIso der Tests) muss zur Browser-Zeitzone passen.
process.env.TZ = 'Europe/Vienna';

import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:5174',
    trace: 'off',
    screenshot: 'only-on-failure',
    locale: 'de-AT',
    timezoneId: 'Europe/Vienna',
  },
  projects: [
    { name: 'Pixel 7', use: { ...devices['Pixel 7'] } },
    {
      name: 'iPhone 14',
      use: { ...devices['iPhone 14'], browserName: 'chromium', defaultBrowserType: 'chromium' },
    },
  ],
  webServer: {
    command: 'npx vite --mode emulator --port 5174 --strictPort',
    url: 'http://localhost:5174',
    // Nie einen laufenden Dev-Server wiederverwenden: er könnte auf das echte Backend zeigen.
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
