import { expect, test } from '@playwright/test'
import { PAGES, THEMES, VIEWPORTS, open } from './pages.ts'

/**
 * How far the page scrolls sideways, and the elements that stick out of the window without a
 * scrolling container around them. Both have to be nothing. A container that only clips does
 * not count: what it cuts off cannot be reached. As the design system's own test measures it.
 */
const measure = () => {
  const width = document.documentElement.clientWidth
  const sticking: string[] = []
  for (const element of document.querySelectorAll('body *')) {
    const box = element.getBoundingClientRect()
    if (box.width === 0 || box.height === 0 || box.right <= width + 0.5) continue
    let parent = element.parentElement
    let contained = false
    while (parent) {
      const style = getComputedStyle(parent)
      if (['auto', 'scroll'].includes(style.overflowX) || style.position === 'fixed') {
        contained = true
        break
      }
      parent = parent.parentElement
    }
    if (!contained)
      sticking.push(`${element.tagName.toLowerCase()}.${element.getAttribute('class') ?? ''}`)
  }
  return { scroll: document.documentElement.scrollWidth - width, sticking: sticking.slice(0, 5) }
}

for (const { name, viewport, isMobile, hasTouch } of VIEWPORTS) {
  for (const theme of THEMES) {
    test.describe(`${name}, ${theme}`, () => {
      test.use({ viewport, isMobile, hasTouch, colorScheme: theme })

      for (const { name: pageName, path } of PAGES) {
        test(`${pageName} does not overflow sideways`, async ({ page }) => {
          await open(page, path, theme)
          expect(await page.evaluate(measure)).toEqual({ scroll: 0, sticking: [] })
        })
      }
    })
  }
}
