import { defineVitestProject } from '@nuxt/test-utils/config'
import { defineConfig } from 'vitest/config'

const nuxt = await defineVitestProject({
  test: { name: 'nuxt', include: ['tests/nuxt/*.test.ts'], environment: 'nuxt' },
})
// the app, loaded before a file's tests start: after Nuxt's own setup file, which starts each file
// by throwing away every module loaded before it
nuxt.test!.setupFiles = [nuxt.test!.setupFiles!, 'tests/nuxt/setup.ts'].flat()

/**
 * Two kinds of unit tests: plain ones in tests/, which import what they test, and ones in
 * tests/nuxt/, which run inside the Nuxt app, with its auto-imports, components and router. The
 * browser tests are Playwright's, in tests/browser.
 */
export default defineConfig({
  test: {
    projects: [{ test: { name: 'unit', include: ['tests/*.test.ts'], environment: 'node' } }, nuxt],
  },
})
