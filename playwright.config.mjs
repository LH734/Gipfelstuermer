import { defineConfig } from '@playwright/test';

const PORT = 8790;
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 180_000,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: `http://127.0.0.1:${PORT}/`,
    channel: 'chrome', // vorhandenes Google Chrome, kein zusätzlicher Browser-Download
    serviceWorkers: 'allow',
  },
  projects: [
    { name: 'tablet-quer', use: { viewport: { width: 1024, height: 768 }, hasTouch: true } },
    { name: 'tablet-hoch', use: { viewport: { width: 768, height: 1024 }, hasTouch: true } },
    { name: 'handy', use: { viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true } },
  ],
  webServer: {
    command: `python3 -m http.server ${PORT} --bind 127.0.0.1`,
    url: `http://127.0.0.1:${PORT}/index.html`,
    reuseExistingServer: true,
    stdout: 'ignore',
    stderr: 'ignore',
  },
});
