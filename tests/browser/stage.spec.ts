import { expect, test, type Locator, type Page } from '@playwright/test'
import { THEMES, VIEWPORTS, measureOverflow, open } from './pages.ts'

/*
 * The stage of the running example: Reset, the example that stops, the example that loads, and a
 * whole page in a frame. The pages under /fixtures/ are the browser tests' own, from the layer in
 * tests/fixtures/stage that their build adds.
 */

const DEMO = '/demos/search-as-you-type'
const STOPPED = '/fixtures/stopped-example'
const SLOW = '/fixtures/slow-example'
const CLIENT_ONLY = '/fixtures/client-only-example'
const WHOLE_PAGE = '/fixtures/whole-page'
const FRAMED = '/fixtures/user-search'

const phone = VIEWPORTS.find(({ name }) => name === 'phone')!
const desktop = VIEWPORTS.find(({ name }) => name === 'desktop')!

/** The widths the stage is checked at: a phone, a tablet, one column short of 64rem, two halves. */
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

/** The parts of the left half a test uses. */
const parts = (page: Page) => {
  const stage = page.getByRole('region', { name: 'Example and its code' })
  return {
    stage,
    bar: stage.locator(':scope > .demo-showcase__bar'),
    viewSwitch: stage.getByRole('group', { name: 'View' }),
    preview: stage.getByRole('button', { name: 'Preview' }),
    code: stage.getByRole('button', { name: 'Code' }),
    reset: stage.getByRole('button', { name: 'Reset', exact: true }),
    open: stage.getByRole('link', { name: 'Open' }),
    status: stage.locator(':scope > [role="status"]'),
    search: stage.getByRole('searchbox'),
    stopped: stage.getByRole('alert'),
    restart: stage.getByRole('button', { name: 'Reset example' }),
    breaker: stage.getByRole('button', { name: 'Break the example' }),
    loading: stage.getByText('Loading example'),
    frame: stage.locator('iframe'),
    body: page.locator('.demo-showcase__body'),
  }
}

/** An element's box on the page, from the top of the document. */
const pageBox = (locator: Locator) =>
  locator.evaluate((element) => {
    const { x, y, width, height } = element.getBoundingClientRect()
    return { x, y: y + scrollY, width, height }
  })

/** Where the last character of an element's text ends. */
const textEnd = (locator: Locator) =>
  locator.evaluate((element) => {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
    let last: Text | undefined
    while (walker.nextNode())
      if (walker.currentNode.textContent!.trim()) last = walker.currentNode as Text
    const end = last!.textContent!.trimEnd().length
    const range = document.createRange()
    range.setStart(last!, end - 1)
    range.setEnd(last!, end)
    return range.getBoundingClientRect().right
  })

/**
 * Where the baseline of an element's first line is: the bottom of an empty inline block put at
 * the start of its text, which sits on the baseline.
 */
const baseline = (locator: Locator) =>
  locator.evaluate((element) => {
    const label = element.querySelector('span') ?? element
    const probe = document.createElement('span')
    probe.style.display = 'inline-block'
    probe.style.width = '0'
    probe.style.height = '0'
    label.prepend(probe)
    const y = probe.getBoundingClientRect().bottom
    probe.remove()
    return y
  })

for (const { name, viewport, isMobile, hasTouch } of [desktop, phone]) {
  test.describe(`${name}, Reset`, () => {
    test.use({ viewport, isMobile, hasTouch, colorScheme: 'dark' })

    test('the focus goes Preview, Code, Reset, then the example', async ({ page }) => {
      await open(page, DEMO, 'dark')
      const { preview, code, reset, search } = parts(page)
      await preview.focus()
      for (const next of [code, reset, search]) {
        await page.keyboard.press('Tab')
        await expect(next).toBeFocused()
      }
    })

    test('starts the example again from the keyboard, says so, and keeps the focus', async ({
      page,
    }) => {
      await open(page, DEMO, 'dark')
      const { reset, search, status } = parts(page)
      await search.fill('ma')
      await expect(page.getByRole('search').getByRole('listitem').first()).toBeVisible()

      await reset.focus()
      await page.keyboard.press('Enter')
      await expect(search).toHaveValue('')
      await expect(page.getByRole('search').getByRole('listitem')).toHaveCount(0)
      await expect(status).toHaveText('Example reset')
      await expect(reset).toBeFocused()

      await search.fill('ni')
      await reset.focus()
      await page.keyboard.press('Space')
      await expect(search).toHaveValue('')
      await expect(reset).toBeFocused()
    })

    test('ends its label on the right gutter, on the baseline of the switch', async ({ page }) => {
      await open(page, DEMO, 'dark')
      const { stage, preview, reset } = parts(page)
      const right = await stage.evaluate((element) => {
        const box = element.getBoundingClientRect()
        return box.right - Number.parseFloat(getComputedStyle(element).borderRightWidth)
      })
      expect(await textEnd(reset)).toBe(right - 16)
      expect(await baseline(reset)).toBe(await baseline(preview))
    })

    test('comes and goes with the example, and nothing else in the bar moves', async ({ page }) => {
      await open(page, DEMO, 'dark')
      const { bar, viewSwitch, code, preview, reset } = parts(page)
      const before = { bar: await bar.boundingBox(), switch: await viewSwitch.boundingBox() }
      await code.click()
      await expect(reset).toHaveCount(0)
      expect({ bar: await bar.boundingBox(), switch: await viewSwitch.boundingBox() }).toEqual(
        before,
      )
      await preview.click()
      await expect(reset).toBeVisible()
    })
  })
}

for (const { name, viewport, isMobile, hasTouch } of [desktop, phone]) {
  test.describe(`${name}, the example stopped`, () => {
    test.use({ viewport, isMobile, hasTouch, colorScheme: 'light' })

    test('shows why it stopped, and starts again from the keyboard', async ({ page }) => {
      await open(page, STOPPED, 'light')
      const { breaker, stopped, restart, reset, status } = parts(page)
      await breaker.click()
      await expect(stopped).toContainText('The example stopped')
      await expect(stopped.locator('code')).toHaveText('TypeError: The example broke on purpose')

      await restart.focus()
      await page.keyboard.press('Enter')
      await expect(stopped).toHaveCount(0)
      await expect(breaker).toBeVisible()
      await expect(status).toHaveText('Example reset')
      // its button went with it: the focus is on the bar's Reset
      await expect(reset).toBeFocused()
    })

    test('leaves the code and the text usable', async ({ page }) => {
      await open(page, STOPPED, 'light')
      const { breaker, stopped, code, preview } = parts(page)
      await breaker.click()
      await code.click()
      await expect(page.getByRole('region', { name: 'BreakingExample.vue' })).toBeVisible()
      await expect(page.getByRole('region', { name: 'Explanation' })).toContainText(
        'The text under the example.',
      )
      await preview.click()
      await expect(stopped).toBeVisible()
    })
  })
}

test.describe('phone, the example stopped', () => {
  test.use({ ...phone, colorScheme: 'dark' })

  test('the text under the example starts at one place, whatever shows', async ({ page }) => {
    await open(page, STOPPED, 'dark')
    const { preview, code, breaker, stopped, stage, body } = parts(page)
    const measure = async () => ({
      text: (await pageBox(body)).y,
      stage: (await pageBox(stage)).height,
    })
    const first = await measure()

    await code.click()
    expect(await measure()).toEqual(first)
    await preview.click()
    await breaker.click()
    await expect(stopped).toBeVisible()
    expect(await measure()).toEqual(first)
    await code.click()
    expect(await measure()).toEqual(first)
    await preview.click()
    expect(await measure()).toEqual(first)
  })
})

test.describe('the example loading', () => {
  test.use({ viewport: desktop.viewport, colorScheme: 'dark' })

  test('says it is loading in the middle of the panel, until the example has started', async ({
    page,
  }) => {
    await open(page, SLOW, 'dark')
    const { reset, loading, stage } = parts(page)
    const started = stage.locator('.slow-example')
    await expect(started).toBeVisible()

    await reset.click()
    await expect(started).toHaveCount(0)
    await expect(loading).toBeVisible()
    const [panel, words] = [
      await stage.locator('.demo-stage').boundingBox(),
      await loading.boundingBox(),
    ]
    expect(Math.abs(words!.x + words!.width / 2 - (panel!.x + panel!.width / 2))).toBeLessThan(1)
    expect(Math.abs(words!.y + words!.height / 2 - (panel!.y + panel!.height / 2))).toBeLessThan(1)

    await expect(started).toBeVisible()
    await expect(loading).toHaveCount(0)
  })

  test('says a client-only example is loading until the app has taken the page over', async ({
    page,
  }) => {
    // the app's scripts arrive late, so the page stays as the server sent it for a while
    await page.route('**/_nuxt/*.js', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1500))
      await route.continue()
    })
    await page.goto(CLIENT_ONLY, { waitUntil: 'commit' })
    const { loading, search } = parts(page)
    await expect(loading).toBeVisible()
    await expect(search).toBeVisible({ timeout: 15_000 })
    await expect(loading).toHaveCount(0)
  })
})

test.describe('a whole page in a frame', () => {
  test.use({ viewport: desktop.viewport, colorScheme: 'dark' })

  test('fills the panel with the page, which opens alone from the bar', async ({ page }) => {
    await open(page, WHOLE_PAGE, 'dark')
    const { frame, open: openLink, reset } = parts(page)
    expect(await frame.boundingBox()).toEqual(await page.locator('.demo-stage').boundingBox())
    await expect(frame.contentFrame().getByRole('searchbox')).toBeVisible()
    await expect(frame).toHaveAttribute('title', 'A whole page')

    // Open stands before Reset, which ends the bar
    const [link, button] = [await openLink.boundingBox(), await reset.boundingBox()]
    expect(link!.x + link!.width).toBeLessThanOrEqual(button!.x)
    await expect(openLink).toHaveAttribute('href', FRAMED)

    await openLink.click()
    await page.waitForURL(`**${FRAMED}`)
    await expect(page.getByRole('searchbox')).toBeVisible()
    await expect(page.locator('.demo-showcase')).toHaveCount(0)
  })

  test('Reset loads the page again, and keeps the focus', async ({ page }) => {
    await open(page, WHOLE_PAGE, 'dark')
    const { frame, reset, status } = parts(page)
    const search = frame.contentFrame().getByRole('searchbox')
    await search.fill('ma')
    await frame.evaluate((element: HTMLIFrameElement) => {
      ;(element.contentWindow as Window & { loaded?: string }).loaded = 'before'
    })

    await reset.focus()
    await page.keyboard.press('Enter')
    await expect(status).toHaveText('Example reset')
    await expect(reset).toBeFocused()
    await expect(frame.contentFrame().getByRole('searchbox')).toHaveValue('')
    expect(
      await frame.evaluate(
        (element: HTMLIFrameElement) =>
          (element.contentWindow as Window & { loaded?: string }).loaded,
      ),
    ).toBeUndefined()
  })

  test('follows a theme switch in the page around it, without loading again', async ({ page }) => {
    await open(page, WHOLE_PAGE, 'dark')
    const { frame } = parts(page)
    const framed = frame.contentFrame()
    await expect(framed.locator('html')).toHaveClass('dark')
    await framed.getByRole('searchbox').fill('ma')

    // the theme switched as a theme button does: through the color mode of the page around it
    await page.evaluate(() => {
      const app = (document.querySelector('#__nuxt') as Element & { __vue_app__: App }).__vue_app__
      app.config.globalProperties.$colorMode.preference = 'light'

      interface App {
        config: { globalProperties: { $colorMode: { preference: string } } }
      }
    })
    await expect(page.locator('html')).toHaveClass('light')
    await expect(framed.locator('html')).toHaveClass('light')
    // the page in the frame was not loaded again: what was typed is still there
    await expect(framed.getByRole('searchbox')).toHaveValue('ma')
  })
})

for (const { name, viewport, isMobile, hasTouch } of WIDTHS) {
  for (const theme of THEMES) {
    test.describe(`${name}, ${theme}`, () => {
      test.use({ viewport, isMobile, hasTouch, colorScheme: theme })

      test('the stopped example does not make the page overflow sideways', async ({ page }) => {
        await open(page, STOPPED, theme)
        const { breaker, stopped } = parts(page)
        await breaker.click()
        await expect(stopped).toBeVisible()
        expect(await page.evaluate(measureOverflow)).toEqual({ scroll: 0, sticking: [] })
      })

      test('a page in a frame does not make the page overflow sideways', async ({ page }) => {
        await open(page, WHOLE_PAGE, theme)
        const { frame } = parts(page)
        await expect(frame.contentFrame().getByRole('searchbox')).toBeVisible()
        expect(await page.evaluate(measureOverflow)).toEqual({ scroll: 0, sticking: [] })
        expect(await frame.contentFrame().locator('html').evaluate(measureOverflow)).toEqual({
          scroll: 0,
          sticking: [],
        })
      })
    })
  }
}
