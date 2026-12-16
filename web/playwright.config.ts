import { defineConfig, devices } from '@playwright/test';

const port = 4280;

/**
 * Runs against the prerendered build, served by e2e/static-server.mjs from the real
 * staticwebapp.config.json (headers, 404 rewrite, trailing slash). See the README for why not `swa start`.
 * Run `npm run build` first.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${port}`,
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `node e2e/static-server.mjs dist/portfolio/browser ${port}`,
    url: `http://localhost:${port}/`,
    reuseExistingServer: !process.env['CI'],
    timeout: 120_000,
  },
});
