import { expect, test } from '@playwright/test'
import { PAGES, THEMES, VIEWPORTS, measureOverflow, open } from './pages.ts'

for (const { name, viewport, isMobile, hasTouch } of VIEWPORTS) {
  for (const theme of THEMES) {
    test.describe(`${name}, ${theme}`, () => {
      test.use({ viewport, isMobile, hasTouch, colorScheme: theme })

      for (const { name: pageName, path } of PAGES) {
        test(`${pageName} does not overflow sideways`, async ({ page }) => {
          await open(page, path, theme)
          expect(await page.evaluate(measureOverflow)).toEqual({ scroll: 0, sticking: [] })
        })
      }
    })
  }
}
