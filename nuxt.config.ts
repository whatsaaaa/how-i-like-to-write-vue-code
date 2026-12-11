import { theme } from '@whatsaaaa/ui-vue'
import { colorModeInitScript } from '@whatsaaaa/ui-vue/color-mode'
import { COLOR_MODE_STORAGE_KEY } from './shared/utils/color-mode'

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: ['@nuxt/ui'],
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  css: ['~/assets/css/main.css'],
  ui: { theme, fonts: false }, // the design system brings its fonts
  colorMode: { storageKey: COLOR_MODE_STORAGE_KEY },
  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      link: [{ rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
      // The theme-color tags come from the server only: server/plugins/theme-color.ts
      script: [{ innerHTML: colorModeInitScript }],
    },
  },
  typescript: {
    tsConfig: {
      // The pages of the browser tests, which only their build has: tests/fixtures/stage
      include: ['../tests/fixtures/stage/app/**/*'],
    },
    nodeTsConfig: {
      include: [
        // Type-checks the root configs too, as the template's tsconfig does
        '../*.config.ts',
        // The type of a ?source import, which modules/demo-source.ts makes
        '../shared/demo-source.d.ts',
        // The tests that run outside the app, and the browser tests. The ones in tests/nuxt run in
        // the app, and @nuxt/test-utils checks them as part of it
        '../tests/*.ts',
        '../tests/fixtures/**/*.ts',
        '../tests/browser/**/*.ts',
      ],
    },
  },
})
