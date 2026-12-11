import { defineConfig, devices } from '@playwright/test'

/**
 * Browser tests of the built app, which "pnpm test:browser" builds first, with the pages of the
 * tests' own in tests/fixtures/stage. They measure the pages, with no screenshots to compare, so
 * they run the same on every system.
 *
 * Every run serves it itself, on a port of its own, and never takes a server that is already
 * running for its own: that could be another copy of the project with another build.
 * BROWSER_TEST_URL names a server to test instead, such as one started by hand from the tests'
 * build:
 *
 *   pnpm test:browser:build
 *   pnpm preview
 *   BROWSER_TEST_URL=http://localhost:3000 pnpm test:browser:run
 */

// set by then in the tests: every worker reads this file again, after the server below has started
const serverUrl = process.env.BROWSER_TEST_URL

export default defineConfig({
  testDir: 'tests/browser',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: serverUrl,
  },
  webServer: serverUrl
    ? undefined
    : {
        // port 0: the server binds a port the system picks, then prints its address
        command: 'node .output/server/index.mjs',
        env: { PORT: '0', HOST: '127.0.0.1' },
        // the address the server prints, which goes to the environment as BROWSER_TEST_URL
        wait: { stdout: /Listening on (?<browser_test_url>http\S+)/ },
      },
})
