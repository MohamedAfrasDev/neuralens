import { defineConfig } from '@playwright/test';

/** Uses the installed Google Chrome, so no browser download. Point BASE_URL at a preview to test it instead. */
export default defineConfig({
  testDir: './tests/e2e',
  timeout: 90_000,
  workers: 1,
  use: { baseURL: process.env.BASE_URL ?? 'http://localhost:3100', channel: 'chrome' },
  projects: [
    { name: '3d', grepInvert: /@nogl/, use: { launchOptions: { args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] } } },
    { name: 'no-webgl', grep: /@nogl/, use: { launchOptions: { args: ['--disable-webgl', '--disable-3d-apis'] } } },
  ],
  webServer: process.env.BASE_URL ? undefined : { command: 'npx next start -p 3100', url: 'http://localhost:3100', reuseExistingServer: true },
});
