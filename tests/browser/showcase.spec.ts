import { expect, test, type Locator, type Page } from '@playwright/test'
import { THEMES, VIEWPORTS, open } from './pages.ts'

const PATH = '/fixtures/search-as-you-type'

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

/** The parts of the element a test measures. */
const parts = (page: Page) => {
  const showcase = page.locator('.demo-showcase')
  return {
    showcase,
    stage: showcase.locator('.demo-showcase__stage'),
    stageBar: showcase.locator('.demo-showcase__stage > .demo-showcase__bar'),
    viewSwitch: showcase.getByRole('group', { name: 'View' }),
    preview: showcase.getByRole('button', { name: 'Preview' }),
    text: showcase.getByRole('region', { name: 'Explanation' }),
    textBar: showcase.locator('.demo-showcase__bar--text'),
    path: showcase.locator('.demo-showcase__path'),
    kind: showcase.locator('.demo-showcase__kind'),
    kindLabel: showcase.locator('.demo-showcase__kind > span').first(),
    title: showcase.getByRole('heading', { level: 1 }),
    lead: showcase.locator('.demo-showcase__head > p'),
    body: showcase.locator('.demo-showcase__body'),
  }
}

/**
 * The widths with one column: the phone, the tablet, and a width short of 64rem where the column is
 * wider than the system's measure, so the text is narrower than the page.
 */
const ONE_COLUMN = [
  ...VIEWPORTS.filter(({ name }) => name !== 'desktop'),
  {
    name: 'narrow desktop',
    viewport: { width: 960, height: 800 },
    isMobile: false,
    hasTouch: false,
  },
] as const

for (const theme of THEMES) {
  test.describe(`desktop, ${theme}`, () => {
    const desktop = VIEWPORTS.find(({ name }) => name === 'desktop')!
    test.use({ viewport: desktop.viewport, colorScheme: theme })

    test('the two halves are equal, and the page itself does not scroll', async ({ page }) => {
      await open(page, PATH, theme)
      const { stage, text } = parts(page)
      const [left, right] = [await box(stage), await box(text)]
      expect(left.width).toBe(right.width)
      expect(left.x + left.width).toBe(right.x)
      expect(left.height).toBe(desktop.viewport.height)
      expect(right.height).toBe(desktop.viewport.height)
      expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(
        desktop.viewport.height,
      )
    })

    test('the two bars are one height, on one line, with one baseline', async ({ page }) => {
      await open(page, PATH, theme)
      const { stageBar, textBar, preview, path, kindLabel } = parts(page)
      const [left, right] = [await box(stageBar), await box(textBar)]
      expect(left.height).toBe(48)
      expect(right.height).toBe(left.height)
      expect(right.y).toBe(left.y)

      const label = await baseline(preview)
      expect(await baseline(path)).toBe(label)
      expect(await baseline(kindLabel)).toBe(label)
    })

    test('the path, the title and the text stand on one edge, and the tag ends where the text does', async ({
      page,
    }) => {
      await open(page, PATH, theme)
      const { path, kind, title, body } = parts(page)
      const edge = (await box(path)).x
      expect((await box(title)).x).toBe(edge)
      const paragraph = await box(body.locator('> p').first())
      expect(paragraph.x).toBe(edge)
      const tag = await box(kind)
      expect(tag.x + tag.width).toBe(paragraph.x + paragraph.width)
      // the path is the page's route
      expect(await path.locator('> span').allTextContents()).toEqual([
        'fixtures',
        'search-as-you-type',
      ])
    })

    test('the text scrolls on its own, under its bar', async ({ page }) => {
      await open(page, PATH, theme)
      const { stageBar, text, textBar } = parts(page)
      const stageBefore = await box(stageBar)
      const before = await box(textBar)
      await text.evaluate((element) => element.scrollTo(0, 400))
      expect(await text.evaluate((element) => element.scrollTop)).toBe(400)
      expect(await box(textBar)).toEqual(before)
      expect(await box(stageBar)).toEqual(stageBefore)
    })
  })
}

for (const { name, viewport, isMobile, hasTouch } of ONE_COLUMN) {
  for (const theme of THEMES) {
    test.describe(`${name}, ${theme}`, () => {
      test.use({ viewport, isMobile, hasTouch, colorScheme: theme })

      test('one column: the path, the title, the example, then the text', async ({ page }) => {
        await open(page, PATH, theme)
        const { showcase, path, title, stage, body } = parts(page)
        const order = [await box(path), await box(title), await box(stage), await box(body)]
        for (const [above, below] of order
          .slice(0, -1)
          .map((part, index) => [part, order[index + 1]!]))
          expect(above!.y + above!.height).toBeLessThanOrEqual(below!.y)

        // the example runs from edge to edge, and the page scrolls
        const column = await box(showcase)
        expect((await box(stage)).width).toBe(column.width)
        expect(column.width).toBe(viewport.width)
        expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeGreaterThan(
          viewport.height,
        )
      })

      test('the path and the tag share a baseline, and the path stands on the text edge', async ({
        page,
      }) => {
        await open(page, PATH, theme)
        const { path, kindLabel, title, viewSwitch } = parts(page)
        expect(await baseline(kindLabel)).toBe(await baseline(path))
        const edge = (await box(title)).x
        expect(edge).toBe(16)
        expect((await box(viewSwitch)).x).toBe(edge)
      })

      test('the tag and the lead end where the text does', async ({ page }) => {
        await open(page, PATH, theme)
        const { kind, lead, body } = parts(page)
        const paragraph = await box(body.locator('> p').first())
        const end = paragraph.x + paragraph.width
        const tag = await box(kind)
        expect(tag.x + tag.width).toBe(end)
        const intro = await box(lead)
        expect(intro.x + intro.width).toBe(end)
      })
    })
  }
}
