import { defineConfig, devices } from '@playwright/test'

/**
 * Browser tests of the built app, which "pnpm test:browser" builds first. They measure the pages,
 * with no screenshots to compare, so they run the same on every system.
 *
 * Every run starts the built server itself, on a port the system picks, and never takes a server
 * that is already running for its own: that could be another copy of the repository with another
 * build. APP_URL names a server to test instead:
 *
 *   APP_URL=http://127.0.0.1:3000 pnpm test:browser:run
 */
export default defineConfig({
  testDir: 'tests/browser',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    ...devices['Desktop Chrome'],
    // set by then: every worker reads this file again, after the server below has started
    baseURL: process.env.APP_URL,
  },
  webServer: process.env.APP_URL
    ? undefined
    : {
        command: 'node .output/server/index.mjs',
        env: { PORT: '0', HOST: '127.0.0.1' },
        // the address the server prints, which goes to the environment as APP_URL
        wait: { stdout: /Listening on (?<app_url>http\S+)/ },
      },
})
