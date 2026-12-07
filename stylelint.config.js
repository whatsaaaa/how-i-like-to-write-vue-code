/**
 * The stylesheets take every color from a design system token: the design system's config makes a
 * hex value, a named color or a color function an error, and a variable that nothing defines too.
 */
export default {
  extends: ['@whatsaaaa/design-system/stylelint'],
  ignoreFiles: ['**/dist/**', '**/coverage/**'],
  rules: {
    // BEM names, as the design system's own (.ws-tag--outline, .demo-showcase__bar)
    'selector-class-pattern': null,
    // the pseudo-classes of Vue's scoped styles
    'selector-pseudo-class-no-unknown': [
      true,
      { ignorePseudoClasses: ['deep', 'slotted', 'global'] },
    ],
  },
  overrides: [
    {
      files: ['**/*.vue'],
      customSyntax: 'postcss-html',
    },
  ],
}
