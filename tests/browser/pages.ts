import { expect, type Page } from '@playwright/test'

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

/**
 * Opens a page in the theme the browser asks for, once the app has taken over and the fonts that
 * set every measure are in.
 */
export async function open(page: Page, path: string, theme: (typeof THEMES)[number]) {
  await page.goto(path)
  await expect(page.locator('html')).toHaveClass(theme)
  await page.evaluate(() => document.fonts.ready)
}
