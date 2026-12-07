import whatsaaaa from '@whatsaaaa/eslint-config'

export default whatsaaaa(
  { vue: true, ignores: ['**/.nuxt/**', '**/.output/**'] },

  // Nuxt names these by their path, not their file alone: app/components/demo/Showcase.vue is
  // DemoShowcase, and a page or a layout is never used by its name
  {
    name: 'app/nuxt',
    files: ['app/pages/**/*.vue', 'app/layouts/**/*.vue', 'app/components/*/**/*.vue'],
    rules: { 'vue/multi-word-component-names': 'off' },
  },
)
