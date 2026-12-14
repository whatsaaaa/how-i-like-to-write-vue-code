import { expect, test, type Locator, type Page } from '@playwright/test'
import { THEMES, VIEWPORTS, measureOverflow, open } from './pages.ts'

const PATH = '/fixtures/search-as-you-type'

const phone = VIEWPORTS.find(({ name }) => name === 'phone')!
const desktop = VIEWPORTS.find(({ name }) => name === 'desktop')!

/** The widths the page is checked at with code marked: a phone, a tablet, one column short of 64rem, two halves. */
const WIDTHS = [
  phone,
  VIEWPORTS.find(({ name }) => name === 'tablet')!,
  {
    name: 'narrow desktop',
    viewport: { width: 960, height: 800 },
    isMobile: false,
    hasTouch: false,
  },
  desktop,
] as const

/** The parts of the page a test uses. */
const parts = (page: Page) => {
  const stage = page.getByRole('region', { name: 'Example and its code' })
  const text = page.getByRole('region', { name: 'Explanation' })
  return {
    stage,
    code: stage.getByRole('button', { name: 'Code' }),
    selectedTab: stage.getByRole('tab', { selected: true }),
    panel: stage.getByRole('tabpanel'),
    mark: stage.locator('mark'),
    // the words of the text that name the watcher, and the caption of the snippet of it
    watcher: text.getByRole('button', { name: 'A watcher on term' }),
    caption: text.getByRole('figure').getByRole('button', { name: 'useUserSearch.ts' }),
    helper: text.getByRole('button', { name: 'request helper' }),
  }
}

/** Presses a button with the mouse, or with the keyboard: the focus on it, then Enter. */
async function press(button: Locator, input: 'mouse' | 'keyboard') {
  await button.scrollIntoViewIfNeeded()
  if (input === 'mouse') await button.click()
  else {
    await button.focus()
    await button.press('Enter')
  }
}

/**
 * Where the marked lines are, against the code's panel, the window and the lines of the code: the
 * boxes of the mark, the panel and the code, the line boxes around the mark's edges, and where the
 * text of each line starts.
 */
const measureMark = () => {
  const mark = document.querySelector('.demo-code__mark')
  const panel = document.querySelector('.demo-code__file')
  const pre = panel?.querySelector('pre')
  if (!mark || !panel || !pre) throw new Error('nothing is marked')

  const lines = [...pre.querySelectorAll('.line')]
  const marked = [...mark.querySelectorAll('.line')]
  const first = lines.indexOf(marked[0]!)
  // Where each line box starts. A line's text sits in its line box at one height on every line,
  // so the first line, which starts at the top of the code, gives how far: the browser lays the
  // lines out in its own units, so the line height times a count can be a fraction of a pixel off.
  const codeTop =
    pre.getBoundingClientRect().top + Number.parseFloat(getComputedStyle(pre).paddingTop)
  const textTop = (line: Element) => line.getBoundingClientRect().top
  const lineTop = (index: number) => codeTop + textTop(lines[index]!) - textTop(lines[0]!)

  /** Where a line starts: the left edge of its first character, a space too. */
  const lineStart = (line: Element) => {
    const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) {
      const node = walker.currentNode as Text
      if (!node.data) continue
      const range = document.createRange()
      range.setStart(node, 0)
      range.setEnd(node, 1)
      return range.getBoundingClientRect().left
    }
  }
  const startsOf = (of: Element[]) =>
    [...new Set(of.map(lineStart).filter((left) => left !== undefined))].toSorted()

  const box = (element: Element) => {
    const { top, bottom, left, right } = element.getBoundingClientRect()
    return { top, bottom, left, right }
  }

  return {
    mark: box(mark),
    panel: {
      ...box(panel),
      // the room the code is seen in, without a scrollbar
      bottom: panel.getBoundingClientRect().top + panel.clientTop + panel.clientHeight,
      scrollWidth: panel.scrollWidth,
      scrollLeft: panel.scrollLeft,
    },
    window: { width: innerWidth, height: innerHeight },
    // the line boxes the mark should hold exactly: from the top of its first to that of the next
    lines: { top: lineTop(first), bottom: lineTop(first + marked.length) },
    count: marked.length,
    // where the lines start, in the mark and out of it
    starts: {
      marked: startsOf(marked),
      unmarked: startsOf(lines.filter((line) => !mark.contains(line))),
    },
  }
}

/** The lines of the watch region of useUserSearch.ts, as the Code view shows them. */
const WATCH_LINES = 9

/**
 * Checks that the watch region is marked and in view: the code shows on useUserSearch.ts, its
 * marked lines are exactly the region's, they run from edge to edge of the panel, and they are in
 * the panel, which is in the window.
 */
async function expectWatchMarked(page: Page) {
  const { code, selectedTab, panel, mark } = parts(page)
  await expect(code).toHaveAttribute('aria-pressed', 'true')
  await expect(selectedTab).toHaveText('useUserSearch.ts')
  await expect(panel).toBeVisible()
  await expect(mark).toHaveCount(1)
  await expect(mark).toContainText('watch(')
  await expect(mark).toContainText('timer = setTimeout(() => search(trimmed), DEBOUNCE)')
  await expect.poll(() => new URL(page.url()).search).toBe('?view=code&file=useUserSearch.ts')

  const measured = await page.evaluate(measureMark)
  expect(measured.count).toBe(WATCH_LINES)

  // the mark holds the region's line boxes, its edges on theirs
  expect(measured.mark.top).toBeCloseTo(measured.lines.top, 1)
  expect(measured.mark.bottom).toBeCloseTo(measured.lines.bottom, 1)

  // from edge to edge of the panel, and as wide as the code scrolls; the text keeps its gutter
  expect(measured.panel.scrollLeft).toBe(0)
  expect(measured.mark.left).toBe(measured.panel.left)
  // a whole number of pixels, the code's scroll width, against the width of its longest line
  expect(
    Math.abs(measured.mark.right - measured.mark.left - measured.panel.scrollWidth),
  ).toBeLessThan(1)
  // every line starts on one edge, the marked ones too
  expect(measured.starts.unmarked).toHaveLength(1)
  expect(measured.starts.marked).toEqual(measured.starts.unmarked)

  // the region is in the panel, and the panel in the window
  expect(measured.mark.top).toBeGreaterThanOrEqual(measured.panel.top)
  expect(measured.mark.bottom).toBeLessThanOrEqual(measured.panel.bottom)
  expect(measured.panel.top).toBeGreaterThanOrEqual(0)
  expect(measured.panel.bottom).toBeLessThanOrEqual(measured.window.height)
}

for (const { name, viewport, isMobile, hasTouch } of [phone, desktop]) {
  test.describe(`${name}, pointing at code`, () => {
    test.use({ viewport, isMobile, hasTouch, colorScheme: 'dark' })

    for (const input of ['mouse', 'keyboard'] as const) {
      for (const target of ['watcher', 'caption'] as const) {
        const what =
          target === 'watcher' ? 'the words that name the watcher' : 'the snippet’s caption'

        test(`${what}, pressed with the ${input}, mark the watcher in the code and give it the focus`, async ({
          page,
        }) => {
          await open(page, PATH, 'dark')
          // the reader has read on, past the words, before going back to them
          await page.getByRole('heading', { name: 'Files' }).scrollIntoViewIfNeeded()

          await press(parts(page)[target], input)
          await expectWatchMarked(page)

          const { mark } = parts(page)
          await expect(mark).toBeFocused()
          // the ring shows for the keyboard, as everywhere, and not for the mouse
          expect(await mark.evaluate((element) => element.matches(':focus-visible'))).toBe(
            input === 'keyboard',
          )
        })
      }
    }

    test('a ref to a whole file opens it at its start, marks nothing and focuses its code', async ({
      page,
    }) => {
      await open(page, `${PATH}?view=code&file=users.api.ts`, 'dark')
      const { panel, selectedTab, mark, helper } = parts(page)
      await panel.evaluate((element) => element.scrollTo(100, 100))
      await page.getByRole('button', { name: 'Preview' }).click()

      await press(helper, 'keyboard')
      await expect(selectedTab).toHaveText('users.api.ts')
      await expect(panel).toBeFocused()
      await expect(mark).toHaveCount(0)
      expect(await panel.evaluate((element) => [element.scrollLeft, element.scrollTop])).toEqual([
        0, 0,
      ])
      const box = (await panel.boundingBox())!
      expect(box.y).toBeGreaterThanOrEqual(0)
      expect(box.y + box.height).toBeLessThanOrEqual(viewport.height)
    })

    test('a ref pressed from the example leaves the file shown before where it was', async ({
      page,
    }) => {
      await open(page, `${PATH}?view=code&file=useUserSearch.ts`, 'dark')
      const { stage, panel, selectedTab, helper } = parts(page)
      const left = await panel.evaluate((element) => {
        element.scrollTo({ top: 300, behavior: 'instant' })
        return element.scrollTop
      })
      expect(left).toBeGreaterThan(0)
      await stage.getByRole('button', { name: 'Preview' }).click()

      await press(helper, 'mouse')
      await expect(selectedTab).toHaveText('users.api.ts')
      await stage.getByRole('tab', { name: 'useUserSearch.ts' }).click()
      await expect(selectedTab).toHaveText('useUserSearch.ts')
      await expect.poll(() => panel.evaluate((element) => element.scrollTop)).toBe(left)
    })

    test('the mark goes with another file, and with the example', async ({ page }) => {
      await open(page, PATH, 'dark')
      const { watcher, mark, stage } = parts(page)
      await press(watcher, 'mouse')
      await expect(mark).toHaveCount(1)
      await stage.getByRole('tab', { name: 'user.ts', exact: true }).click()
      await stage.getByRole('tab', { name: 'useUserSearch.ts' }).click()
      await expect(mark).toHaveCount(0)

      await press(watcher, 'mouse')
      await expect(mark).toHaveCount(1)
      await stage.getByRole('button', { name: 'Preview' }).click()
      await stage.getByRole('button', { name: 'Code' }).click()
      await expect(mark).toHaveCount(0)
    })
  })
}

test.describe('light, the rings on dark code', () => {
  test.use({ viewport: desktop.viewport, colorScheme: 'light' })

  test('the caption’s button and the snippet’s code ring themselves in the dark theme’s color', async ({
    page,
  }) => {
    await open(page, PATH, 'light')
    const { caption } = parts(page)
    const code = page.getByRole('figure').locator('pre')
    const dark = await page.evaluate(() => {
      const probe = document.createElement('div')
      probe.dataset.theme = 'dark'
      probe.style.color = 'var(--ws-color-interactive)'
      document.body.append(probe)
      const color = getComputedStyle(probe).color
      probe.remove()
      return color
    })

    await caption.focus()
    for (const part of [caption, code]) {
      await expect(part).toBeFocused()
      expect(await part.evaluate((element) => element.matches(':focus-visible'))).toBe(true)
      expect(await part.evaluate((element) => getComputedStyle(element).outlineColor)).toBe(dark)
      await page.keyboard.press('Tab')
    }
  })
})

test.describe('desktop, the marked code scrolled sideways', () => {
  test.use({ viewport: desktop.viewport, colorScheme: 'light' })

  test('the mark runs on under the longest line', async ({ page }) => {
    await open(page, PATH, 'light')
    const { watcher, panel, mark } = parts(page)
    await press(watcher, 'mouse')
    await expect(mark).toHaveCount(1)

    const scrolled = await panel.evaluate((element) => {
      element.scrollTo({ left: element.scrollWidth, behavior: 'instant' })
      return element.scrollLeft
    })
    expect(scrolled).toBeGreaterThan(0)
    const [markBox, panelBox] = [await mark.boundingBox(), await panel.boundingBox()]
    // its right edge is the panel's, under the end of the longest line
    expect(Math.abs(markBox!.x + markBox!.width - (panelBox!.x + panelBox!.width))).toBeLessThan(1)
    expect(markBox!.x).toBeLessThan(panelBox!.x)
  })
})

for (const { name, viewport, isMobile, hasTouch } of WIDTHS) {
  for (const theme of THEMES) {
    test.describe(`${name}, ${theme}, code marked`, () => {
      test.use({ viewport, isMobile, hasTouch, colorScheme: theme })

      test('the page does not overflow sideways', async ({ page }) => {
        await open(page, PATH, theme)
        await press(parts(page).watcher, 'mouse')
        await expect(parts(page).mark).toHaveCount(1)
        expect(await page.evaluate(measureOverflow)).toEqual({ scroll: 0, sticking: [] })
      })

      test('the marked lines take the code’s line highlight, as in the dark theme', async ({
        page,
      }) => {
        await open(page, PATH, theme)
        await press(parts(page).watcher, 'mouse')
        const [mark, dark] = await parts(page).mark.evaluate((element) => {
          // the highlight of a code block of the dark theme, to compare with
          const probe = document.createElement('div')
          probe.dataset.theme = 'dark'
          probe.style.background = 'var(--ws-code-line-highlight)'
          document.body.append(probe)
          const result = [getComputedStyle(element), getComputedStyle(probe)].map(
            (style) => style.backgroundColor,
          )
          probe.remove()
          return result
        })
        expect(mark).toBe(dark)
        expect(mark).not.toBe('rgba(0, 0, 0, 0)')
      })
    })
  }
}
