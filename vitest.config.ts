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
          // the app, loaded before a file's tests start
          setupFiles: ['tests/nuxt/setup.ts'],
        },
      }),
    ],
  },
})
