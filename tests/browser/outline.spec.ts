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
    button: showcase.getByRole('button', { name: 'Outline' }),
    // the button, in the page or only in its markup
    anyButton: showcase.getByRole('button', { name: 'Outline', includeHidden: true }),
    list: page.getByRole('dialog', { name: 'Outline' }),
    nav: page.getByRole('navigation', { name: 'Outline' }),
  }
}

/**
 * Where a heading the outline took the text to stands: how far its words are from the top of the
 * text half, and whether that could scroll any further. A heading near the end of the text cannot
 * be brought up as far as the others.
 */
const measureHeading = (id: string) => {
  const heading = document.getElementById(id)
  if (!heading) throw new Error(`no heading has the id ${id}`)
  const text = document.querySelector('.demo-showcase__text')!
  const style = getComputedStyle(heading)
  const top = heading.getBoundingClientRect().top
  return {
    top,
    words: top + Number.parseFloat(style.borderTopWidth) + Number.parseFloat(style.paddingTop),
    atEnd: text.scrollTop >= text.scrollHeight - text.clientHeight - 1,
    focused: document.activeElement === heading,
  }
}

/**
 * Whether the top of a heading's ring shows on screen, between the bar and the heading's words: a
 * row of pixels in the ring's color, across the heading. What the bar covers does not show.
 */
async function ringTopShows(page: Page, id: string, below: number) {
  const heading = await box(page.locator(`#${id}`))
  const { words } = await page.evaluate(measureHeading, id)
  const shot = await page.screenshot({
    clip: { x: heading.x, y: below, width: heading.width, height: words - below },
  })
  return page.evaluate(async (png) => {
    const image = await createImageBitmap(
      await (await fetch(`data:image/png;base64,${png}`)).blob(),
    )
    const context = new OffscreenCanvas(image.width, image.height).getContext('2d')!
    // the ring's color, as the canvas paints it
    context.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(
      '--ws-color-interactive',
    )
    context.fillRect(0, 0, 1, 1)
    const ring = context.getImageData(0, 0, 1, 1).data.slice(0, 3)
    context.drawImage(image, 0, 0)
    const { data } = context.getImageData(0, 0, image.width, image.height)
    const isRing = (pixel: number) =>
      ring.every((value, channel) => Math.abs(data[pixel * 4 + channel]! - value) < 12)
    for (let y = 0; y < image.height; y += 1) {
      let count = 0
      for (let x = 0; x < image.width; x += 1) if (isRing(y * image.width + x)) count += 1
      if (count >= image.width * 0.9) return true
    }
    return false
  }, shot.toString('base64'))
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
      const { text, textBar, button, nav, list } = parts(page)
      const bar = await box(textBar)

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
      // its whole ring shows, under the bar
      expect(await ringTopShows(page, 'open-orders', bar.y + bar.height)).toBe(true)

      // the heading takes the focus from the outline only: it is not a stop of the Tab key
      await expect(page.locator('#open-orders')).toHaveAttribute('tabindex', '-1')

      // a section, whose rule lies on the bar's, shows its whole ring under the bar as well
      await button.focus()
      await page.keyboard.press('Enter')
      await expect(links.first()).toBeFocused()
      for (let step = 0; step < 4; step += 1) await page.keyboard.press('Tab')
      await expect(links.nth(4)).toHaveText('Actions')
      await page.keyboard.press('Enter')
      await expect(page.locator('#actions')).toBeFocused()
      expect(await ringTopShows(page, 'actions', bar.y + bar.height)).toBe(true)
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

    test('an open list goes with the outline when the page drops to one column', async ({
      page,
    }) => {
      await open(page, PATH, theme)
      const { button, anyButton, list } = parts(page)
      await openList(page)

      // the tablet, turned from landscape to portrait
      await page.setViewportSize({ width: 820, height: 1180 })
      await expect(page.getByRole('dialog')).toHaveCount(0)
      await expect(anyButton).toHaveCount(0)
      expect(await page.evaluate(measureOverflow)).toEqual({ scroll: 0, sticking: [] })

      // back to two halves: the outline is back, closed
      await page.setViewportSize(desktop.viewport)
      await expect(button).toBeVisible()
      await expect(button).toHaveAttribute('aria-expanded', 'false')
      await expect(list).toBeHidden()
    })

    // it opens the outline twelve times, so it has the longer time of a slow test
    test('each heading lands under the pinned bar', async ({ page }) => {
      test.slow()
      await open(page, PATH, theme)
      const { textBar, stageBar, nav, list } = parts(page)
      const stageBefore = await box(stageBar)
      const before = await box(textBar)

      const ids = await entries(page)
      expect(ids).toHaveLength(12)
      for (const [index, id] of ids.entries()) {
        await openList(page)
        await nav.getByRole('link').nth(index).click()
        await expect(list).toBeHidden()

        const heading = await page.evaluate(measureHeading, id)
        expect(heading.focused, `${id} has the focus`).toBe(true)
        expect(page.url()).toMatch(new RegExp(`#${id}$`))
        const edge = before.y + before.height
        // never behind the bar: at most a section's rule lies on the bar's own, to the subpixel, as
        // the text scrolls by whole pixels
        expect(Math.round(heading.top), `${id} is under the bar`).toBeGreaterThanOrEqual(edge - 1)
        if (heading.atEnd) expect(heading.words).toBeGreaterThanOrEqual(edge + LANDING - 1)
        else expect(Math.abs(heading.words - (edge + LANDING)), `${id} lands`).toBeLessThan(1)
      }

      // the bars stayed where they were, and the page itself did not scroll
      expect(await box(textBar)).toEqual(before)
      expect(await box(stageBar)).toEqual(stageBefore)
      expect(await page.evaluate(() => document.documentElement.scrollTop)).toBe(0)
    })
  })
}

for (const { name, viewport, isMobile, hasTouch } of WIDTHS) {
  for (const theme of THEMES) {
    test.describe(`${name}, ${theme}`, () => {
      test.use({ viewport, isMobile, hasTouch, colorScheme: theme })

      if (name === 'desktop') {
        test('nothing overflows sideways, with the outline closed or open', async ({ page }) => {
          await open(page, PATH, theme)
          expect(await page.evaluate(measureOverflow)).toEqual({ scroll: 0, sticking: [] })

          const { list } = parts(page)
          await openList(page)
          expect(await page.evaluate(measureOverflow)).toEqual({ scroll: 0, sticking: [] })
          // the list floats over the page, so the measure above does not see it: it is in the window
          const panel = await box(list)
          expect(panel.x).toBeGreaterThanOrEqual(0)
          expect(panel.x + panel.width).toBeLessThanOrEqual(viewport.width)
        })
      } else {
        test('nothing overflows sideways, and one column has no outline', async ({ page }) => {
          await open(page, PATH, theme)
          expect(await page.evaluate(measureOverflow)).toEqual({ scroll: 0, sticking: [] })
          // the bar of the text is a plain line over the example, which holds no control
          await expect(parts(page).anyButton).toHaveCount(0)
        })
      }
    })
  }
}
