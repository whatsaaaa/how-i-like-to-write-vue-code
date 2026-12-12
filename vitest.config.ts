import { defineVitestProject } from '@nuxt/test-utils/config'
import { defineConfig } from 'vitest/config'

/**
 * Two kinds of unit tests: plain ones in tests/, which import what they test, and ones in
 * tests/nuxt/, which run inside the Nuxt app, with its auto-imports, components and router. The
 * browser tests are Playwright's, in tests/browser.
 */
export default defineConfig({
  test: {
    projects: [
      { test: { name: 'unit', include: ['tests/*.test.ts'], environment: 'node' } },
      await defineVitestProject({
        test: {
          name: 'nuxt',
          include: ['tests/nuxt/*.test.ts'],
          environment: 'nuxt',
          // The first mount of a file loads the app's modules as it goes, which takes from one to
          // more than five seconds on a cold start: more than Vitest's default of five.
          testTimeout: 20_000,
        },
      }),
    ],
  },
})
