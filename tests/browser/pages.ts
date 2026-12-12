import { expect, type Frame, type Page } from '@playwright/test'

/** The pages the browser tests open. */
export const PAGES = [
  { name: 'home', path: '/' },
  { name: 'search as you type', path: '/demos/search-as-you-type' },
] as const

/** The widths a page is checked at: a phone, a tablet, and a desktop, where a demo has two halves. */
export const VIEWPORTS = [
  { name: 'phone', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
  { name: 'tablet', viewport: { width: 820, height: 1180 }, isMobile: false, hasTouch: false },
  { name: 'desktop', viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false },
] as const

export const THEMES = ['dark', 'light'] as const

/** The element the app is mounted on, which holds the app once it runs. */
type Root = Element & {
  __vue_app__?: { config: { globalProperties: { $nuxt: { isHydrating: boolean } } } }
}

/**
 * Waits for the app to have taken the page over, a page of a tab or the page in a frame. Until
 * then the page is the server's HTML, whose buttons do nothing yet: a click there is lost.
 */
export const waitForApp = (page: Page | Frame) =>
  page.waitForFunction(
    () =>
      (document.querySelector('#__nuxt') as Root | null)?.__vue_app__?.config.globalProperties.$nuxt
        .isHydrating === false,
  )

/**
 * Opens a page in the theme the browser asks for, once the app has taken over and the fonts that
 * set every measure are in. The theme's class is no sign of the app: the head script puts it on
 * before the app runs.
 */
export async function open(page: Page, path: string, theme: (typeof THEMES)[number]) {
  await page.goto(path)
  await expect(page.locator('html')).toHaveClass(theme)
  await waitForApp(page)
  await page.evaluate(() => document.fonts.ready)
}

/**
 * How far the page scrolls sideways, and the elements that stick out of the window without a
 * scrolling container around them. Both have to be nothing. A container that only clips does
 * not count: what it cuts off cannot be reached. As the design system's own test measures it.
 */
export const measureOverflow = () => {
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
