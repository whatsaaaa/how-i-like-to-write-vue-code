import { expect, test } from '@playwright/test'
import { THEMES, VIEWPORTS, measureOverflow, open } from './pages.ts'

/** A page of the tests with a callout of each kind and a snippet with a line wider than the text. */
const WRITING = '/fixtures/writing-a-demo'

/** The pages whose explanation has snippets and callouts. */
const PAGES = [WRITING, '/fixtures/search-as-you-type']

/** The widths of the other tests, and one short of 64rem, where the text is narrower than the page. */
const WIDTHS = [
  ...VIEWPORTS,
  {
    name: 'narrow desktop',
    viewport: { width: 960, height: 800 },
    isMobile: false,
    hasTouch: false,
  },
]

/**
 * Where each snippet and callout of the explanation starts and ends, against the edges of its text:
 * the gutters the text stands between. Each one has to stand on both.
 */
const measureEdges = () => {
  const body = document.querySelector('.demo-showcase__body')
  if (!body) throw new Error('the page has no explanation')
  const box = body.getBoundingClientRect()
  const style = getComputedStyle(body)
  const start = box.left + Number.parseFloat(style.paddingLeft)
  const end = box.right - Number.parseFloat(style.paddingRight)

  return [...body.querySelectorAll('.demo-snippet, .demo-callout')].map((element) => {
    const { left, right } = element.getBoundingClientRect()
    return {
      element: element.className,
      start: Math.round(left - start),
      end: Math.round(end - right),
    }
  })
}

for (const { name, viewport, isMobile, hasTouch } of WIDTHS) {
  for (const theme of THEMES) {
    test.describe(`${name}, ${theme}`, () => {
      test.use({ viewport, isMobile, hasTouch, colorScheme: theme })

      for (const path of PAGES) {
        test(`${path}: the explanation does not overflow sideways`, async ({ page }) => {
          await open(page, path, theme)
          expect(await page.evaluate(measureOverflow)).toEqual({ scroll: 0, sticking: [] })
        })

        test(`${path}: snippets and callouts stand on the gutters of the text`, async ({
          page,
        }) => {
          await open(page, path, theme)
          const edges = await page.evaluate(measureEdges)
          expect(edges.length).toBeGreaterThan(1)
          for (const edge of edges) expect(edge).toEqual({ ...edge, start: 0, end: 0 })
        })
      }

      test('a line wider than the text scrolls inside its snippet', async ({ page }) => {
        await open(page, WRITING, theme)
        const code = page.getByRole('figure').filter({ hasText: 'long-line.ts' }).locator('pre')
        await code.scrollIntoViewIfNeeded()

        const widths = await code.evaluate((pre) => ({
          scroll: pre.scrollWidth,
          client: pre.clientWidth,
        }))
        expect(widths.scroll).toBeGreaterThan(widths.client)

        // scrolled by the keyboard, as the code takes the focus
        await code.focus()
        await page.keyboard.press('ArrowRight')
        await expect.poll(() => code.evaluate((pre) => pre.scrollLeft)).toBeGreaterThan(0)

        // only the code moves: neither the page nor the text around it
        expect(
          await page.evaluate(() => ({
            page: scrollX,
            text: document.querySelector('.demo-showcase__text')?.scrollLeft,
          })),
        ).toEqual({ page: 0, text: 0 })
      })
    })
  }
}
