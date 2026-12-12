import { expect, test, type Locator, type Page } from '@playwright/test'
import { THEMES, VIEWPORTS, measureOverflow, open } from './pages.ts'

/** A page of the tests whose explanation is long enough for an outline: seven sections. */
const PATH = '/fixtures/long-text'

/** How far under the bar a heading's words land: as far as a section's are under its own rule. */
const LANDING = 24

/** The widths of the other tests, and one short of 64rem, where the text is narrower than the page. */
const WIDTHS = [
  ...VIEWPORTS,
  {
    name: 'narrow desktop',
    viewport: { width: 960, height: 800 },
    isMobile: false,
    hasTouch: false,
  },
] as const

/** An element's box on the page. */
const box = async (locator: Locator) => {
  const rect = await locator.boundingBox()
  if (!rect) throw new Error(`${locator.toString()} is not on screen`)
  return rect
}

/**
 * Where the baseline of an element's first line is: the bottom of an empty inline block put at
 * the start of its text, which sits on the baseline.
 */
const baseline = (locator: Locator) =>
  locator.evaluate((element) => {
    const probe = document.createElement('span')
    probe.style.display = 'inline-block'
    probe.style.width = '0'
    probe.style.height = '0'
    element.prepend(probe)
    const y = probe.getBoundingClientRect().bottom
    probe.remove()
    return y
  })

/** The parts of the page a test measures. */
const parts = (page: Page) => {
  const showcase = page.locator('.demo-showcase')
  return {
    stage: showcase.locator('.demo-showcase__stage'),
    stageBar: showcase.locator('.demo-showcase__stage > .demo-showcase__bar'),
    preview: showcase.getByRole('button', { name: 'Preview' }),
    text: showcase.getByRole('region', { name: 'Explanation' }),
    textBar: showcase.locator('.demo-showcase__bar--text'),
    path: showcase.locator('.demo-showcase__path'),
    kind: showcase.locator('.demo-showcase__kind'),
    kindLabel: showcase.locator('.demo-showcase__kind > span').first(),
    title: showcase.getByRole('heading', { level: 1 }),
    body: showcase.locator('.demo-showcase__body'),
    // the one button that shows at this width: the bar's, or the one after the example
    button: showcase.getByRole('button', { name: 'Outline' }).filter({ visible: true }),
    list: page.getByRole('dialog', { name: 'Outline' }),
    nav: page.getByRole('navigation', { name: 'Outline' }),
  }
}

/**
 * Where a heading the outline took the text to stands: how far its words are from the top of what
 * scrolled, and whether that could scroll any further. A heading near the end of the text cannot
 * be brought up as far as the others.
 */
const measureHeading = (id: string) => {
  const heading = document.getElementById(id)
  if (!heading) throw new Error(`no heading has the id ${id}`)
  const text = document.querySelector('.demo-showcase__text')!
  // the text half scrolls on a wide screen, the page in one column
  const scroller = getComputedStyle(text).display === 'contents' ? document.documentElement : text
  const style = getComputedStyle(heading)
  const top = heading.getBoundingClientRect().top
  return {
    top,
    words: top + Number.parseFloat(style.borderTopWidth) + Number.parseFloat(style.paddingTop),
    atEnd: scroller.scrollTop >= scroller.scrollHeight - scroller.clientHeight - 1,
    focused: document.activeElement === heading,
  }
}

/** Opens the outline with a press on its button, and waits until the list has come in. */
async function openList(page: Page) {
  const { button, list } = parts(page)
  await button.click()
  await expect(list).toBeVisible()
  await list.evaluate((element) =>
    Promise.all(element.getAnimations({ subtree: true }).map((animation) => animation.finished)),
  )
}

/** The ids of the headings the outline lists, in its order. */
async function entries(page: Page) {
  const { nav } = parts(page)
  await openList(page)
  const ids = (await nav
    .getByRole('link')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href')!.slice(1)))) as string[]
  await page.keyboard.press('Escape')
  return ids
}

/**
 * Takes the text to each heading in turn through the outline, and checks where each one lands. It
 * opens the outline twelve times, so its test has the longer time of a slow one.
 */
async function landEachHeading(page: Page, under: () => Promise<number>) {
  test.slow()
  const { nav, list } = parts(page)
  const ids = await entries(page)
  expect(ids).toHaveLength(12)
  for (const [index, id] of ids.entries()) {
    await openList(page)
    await nav.getByRole('link').nth(index).click()
    await expect(list).toBeHidden()

    const heading = await page.evaluate(measureHeading, id)
    expect(heading.focused, `${id} has the focus`).toBe(true)
    expect(page.url()).toMatch(new RegExp(`#${id}$`))
    const edge = await under()
    // never behind the bar: at most a section's rule lies on the bar's own, to the subpixel, as
    // the text scrolls by whole pixels
    expect(Math.round(heading.top), `${id} is under the bar`).toBeGreaterThanOrEqual(edge - 1)
    if (heading.atEnd) expect(heading.words).toBeGreaterThanOrEqual(edge + LANDING - 1)
    else expect(Math.abs(heading.words - (edge + LANDING)), `${id} lands`).toBeLessThan(1)
  }
}

for (const theme of THEMES) {
  test.describe(`desktop, ${theme}`, () => {
    const desktop = VIEWPORTS.find(({ name }) => name === 'desktop')!
    test.use({ viewport: desktop.viewport, colorScheme: theme })

    test('the outline stands in the bar, which keeps its height, its rule and its baseline', async ({
      page,
    }) => {
      await open(page, PATH, theme)
      const { stageBar, textBar, preview, path, kind, kindLabel, button, body } = parts(page)
      const [left, right] = [await box(stageBar), await box(textBar)]
      expect(left.height).toBe(48)
      expect(right.height).toBe(left.height)
      expect(right.y).toBe(left.y)
      expect(await textBar.evaluate((bar) => getComputedStyle(bar).borderBottomWidth)).toBe('1px')

      // in the bar, before the tag, which still ends where the text does
      const control = await box(button)
      const tag = await box(kind)
      expect(control.y).toBeGreaterThanOrEqual(right.y)
      expect(control.y + control.height).toBeLessThanOrEqual(right.y + right.height - 1)
      expect(control.x + control.width).toBeLessThan(tag.x)
      const paragraph = await box(body.locator('> p').first())
      expect(tag.x + tag.width).toBe(paragraph.x + paragraph.width)

      const label = await baseline(preview)
      expect(await baseline(button.locator('[data-slot="label"]'))).toBe(label)
      expect(await baseline(path)).toBe(label)
      expect(await baseline(kindLabel)).toBe(label)
    })

    test('the list hangs under the bar, its end on the end of the text', async ({ page }) => {
      await open(page, PATH, theme)
      const { textBar, kind, list } = parts(page)
      await openList(page)
      const panel = await box(list)
      const bar = await box(textBar)
      const tag = await box(kind)
      expect(panel.y).toBe(bar.y + bar.height + 8)
      expect(panel.x + panel.width).toBe(tag.x + tag.width)
    })

    test('the keyboard opens it, moves through it, closes it and chooses from it', async ({
      page,
    }) => {
      await open(page, PATH, theme)
      const { text, button, nav, list } = parts(page)

      // the first stop in the text half, after the half itself
      await text.focus()
      await page.keyboard.press('Tab')
      await expect(button).toBeFocused()
      await expect(button).toHaveAttribute('aria-expanded', 'false')

      // Enter opens it on its first heading, with the system's ring
      await page.keyboard.press('Enter')
      await expect(list).toBeVisible()
      await expect(button).toHaveAttribute('aria-expanded', 'true')
      const links = nav.getByRole('link')
      await expect(links.first()).toBeFocused()
      const ring = await links
        .first()
        .evaluate((link) => [link.matches(':focus-visible'), getComputedStyle(link).outlineWidth])
      expect(ring).toEqual([true, '2px'])

      // Escape closes it and gives the focus back to its button
      await page.keyboard.press('Escape')
      await expect(list).toBeHidden()
      await expect(button).toBeFocused()

      // Space opens it as well, Tab moves through it, and Enter takes the text to a heading
      await page.keyboard.press('Space')
      await expect(links.first()).toBeFocused()
      await page.keyboard.press('Tab')
      await page.keyboard.press('Tab')
      await expect(links.nth(2)).toBeFocused()
      await expect(links.nth(2)).toHaveText('Open orders')
      await page.keyboard.press('Enter')
      await expect(list).toBeHidden()
      await expect(page.locator('#open-orders')).toBeFocused()
      expect(page.url()).toMatch(/#open-orders$/)

      // the heading takes the focus from the outline only: it is not a stop of the Tab key
      await expect(page.locator('#open-orders')).toHaveAttribute('tabindex', '-1')
    })

    test('a press outside closes it, and the focus goes where the press was', async ({ page }) => {
      await open(page, PATH, theme)
      const { list, title, text } = parts(page)
      await openList(page)
      await expect(list).toBeVisible()
      await title.click()
      await expect(list).toBeHidden()
      await expect(text).toBeFocused()
      expect(await text.evaluate((element) => element.scrollTop)).toBe(0)
    })

    test('each heading lands under the pinned bar', async ({ page }) => {
      await open(page, PATH, theme)
      const { textBar, stageBar } = parts(page)
      const stageBefore = await box(stageBar)
      const before = await box(textBar)
      await landEachHeading(page, async () => {
        const bar = await box(textBar)
        return bar.y + bar.height
      })
      // the bars stayed where they were, and the page itself did not scroll
      expect(await box(textBar)).toEqual(before)
      expect(await box(stageBar)).toEqual(stageBefore)
      expect(await page.evaluate(() => document.documentElement.scrollTop)).toBe(0)
    })

    test('a link to a heading that had no id lands on it', async ({ page }) => {
      await page.goto(`${PATH}#orders-by-city`)
      await expect(page.locator('html')).toHaveClass(theme)
      await page.evaluate(() => document.fonts.ready)
      // the heading has its id once the app has taken over
      await expect(page.locator('#orders-by-city')).toBeAttached()
      const { textBar } = parts(page)
      const bar = await box(textBar)
      const landing = bar.y + bar.height + LANDING
      await expect
        .poll(async () =>
          Math.abs((await page.evaluate(measureHeading, 'orders-by-city')).words - landing),
        )
        .toBeLessThan(1)
    })
  })
}

for (const { name, viewport, isMobile, hasTouch } of WIDTHS.filter(
  ({ name }) => name !== 'desktop',
)) {
  for (const theme of THEMES) {
    test.describe(`${name}, ${theme}`, () => {
      test.use({ viewport, isMobile, hasTouch, colorScheme: theme })

      test('the outline comes after the example, its label and its list on the text edge', async ({
        page,
      }) => {
        await open(page, PATH, theme)
        const { stage, textBar, title, body, button, list } = parts(page)
        // not in the line over the example, whose parts hold no control
        await expect(textBar.getByRole('button', { name: 'Outline' })).toBeHidden()

        const control = await box(button)
        const example = await box(stage)
        expect(control.y).toBeGreaterThan(example.y + example.height)
        expect((await box(body)).y).toBeGreaterThanOrEqual(control.y + control.height)
        const edge = (await box(title)).x
        expect(edge).toBe(16)
        expect((await box(button.locator('[data-slot="label"]'))).x).toBe(edge)

        await openList(page)
        const panel = await box(list)
        expect(panel.x).toBe(edge)
        expect(panel.x + panel.width).toBeLessThanOrEqual(viewport.width - edge)
      })

      test('each heading lands where a link to it does', async ({ page }) => {
        await open(page, PATH, theme)
        // the headings leave room for the bar of the page above them, as on a wide screen
        await landEachHeading(page, async () => 48)
      })
    })
  }
}

for (const { name, viewport, isMobile, hasTouch } of WIDTHS) {
  for (const theme of THEMES) {
    test.describe(`${name}, ${theme}`, () => {
      test.use({ viewport, isMobile, hasTouch, colorScheme: theme })

      test('nothing overflows sideways, with the outline closed or open', async ({ page }) => {
        await open(page, PATH, theme)
        expect(await page.evaluate(measureOverflow)).toEqual({ scroll: 0, sticking: [] })

        const { list } = parts(page)
        await openList(page)
        await expect(list).toBeVisible()
        expect(await page.evaluate(measureOverflow)).toEqual({ scroll: 0, sticking: [] })
        // the list floats over the page, so the measure above does not see it: it is in the window
        const panel = await box(list)
        expect(panel.x).toBeGreaterThanOrEqual(0)
        expect(panel.x + panel.width).toBeLessThanOrEqual(viewport.width)
      })
    })
  }
}
