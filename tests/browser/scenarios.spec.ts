import { expect, test, type Locator, type Page, type Request } from '@playwright/test'
import { THEMES, VIEWPORTS, measureOverflow, open, waitForApp } from './pages.ts'

/*
 * The scenario bar at the foot of the example, and the server playing out the scenario chosen on
 * the demo's requests, so the example shows each of its states with no code of its own for it.
 */

const DEMO = '/demos/search-as-you-type'
/** The search on a page of its own, with no scenario bar. */
const ALONE = '/fixtures/user-search'
/** A demo with more scenarios than a phone has room for, whose example says which it is handed. */
const MANY = '/fixtures/many-scenarios'
/** A demo whose example asks the server for the users matching "ma" as it starts. */
const FETCHING = '/fixtures/fetching-example'

const SCENARIOS = ['Answers', 'Slow', 'Empty', 'Fails'] as const

/** How long the server keeps a Slow request waiting, as server/middleware/demo-scenario.ts says. */
const SLOW_DELAY = 2000

const phone = VIEWPORTS.find(({ name }) => name === 'phone')!
const desktop = VIEWPORTS.find(({ name }) => name === 'desktop')!

/** The widths the bar is checked at: a phone, a tablet, one column short of 64rem, two halves. */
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
  const scenarios = stage.getByRole('group', { name: 'Scenario' })
  // the search is the example, or the page itself where it is alone
  const example = page.getByRole('search')
  return {
    stage,
    bar: stage.locator('.demo-scenario-bar'),
    label: stage.locator('.demo-scenario-bar__label'),
    scenarios,
    scenario: (name: string) => scenarios.getByRole('button', { name, exact: true }),
    pressed: scenarios.locator('[aria-pressed="true"]'),
    preview: stage.getByRole('button', { name: 'Preview' }),
    code: stage.getByRole('button', { name: 'Code' }),
    reset: stage.getByRole('button', { name: 'Reset', exact: true }),
    search: example.getByRole('searchbox'),
    status: example.getByRole('status'),
    failed: example.locator('.ws-callout--danger'),
    retry: example.getByRole('button', { name: 'Try again' }),
    results: example.getByRole('listitem'),
    body: page.locator('.demo-showcase__body'),
  }
}

/** Types a term afresh, so the example asks the server again even for the term it had. */
async function searchFor(page: Page, term: string) {
  const { search } = parts(page)
  await search.fill('')
  await search.fill(term)
}

/** An element's box on the page, from the top of the document. */
const pageBox = (locator: Locator) =>
  locator.evaluate((element) => {
    const { x, y, width, height } = element.getBoundingClientRect()
    return { x, y: y + scrollY, width, height }
  })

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

/** Where the first character of an element's text starts. */
const textStart = (locator: Locator) =>
  locator.evaluate((element) => {
    const range = document.createRange()
    range.selectNodeContents(element)
    return range.getBoundingClientRect().left
  })

/** The box of the left half inside its borders. */
const inner = (locator: Locator) =>
  locator.evaluate((element) => {
    const box = element.getBoundingClientRect()
    const style = getComputedStyle(element)
    return {
      left: box.left + Number.parseFloat(style.borderLeftWidth),
      bottom: box.bottom - Number.parseFloat(style.borderBottomWidth),
    }
  })

/** The scenario the cookie carries to the server, if any. */
const cookie = async (page: Page) =>
  (await page.context().cookies()).find(({ name }) => name === 'demo-scenario')?.value

/** The scenario a request carried to the server in its cookie, if any. */
const carried = async (request: Request) =>
  (await request.headerValue('cookie'))?.match(/(?:^|; )demo-scenario=([^;]*)/)?.[1]

for (const { name, viewport, isMobile, hasTouch } of [desktop, phone]) {
  test.describe(`${name}, the keyboard`, () => {
    test.use({ viewport, isMobile, hasTouch, colorScheme: 'dark' })

    test('the focus goes Preview, Code, Reset, the example, then the scenarios', async ({
      page,
    }) => {
      await open(page, DEMO, 'dark')
      const { preview, code, reset, search, scenario } = parts(page)
      await preview.focus()
      for (const next of [code, reset, search, ...SCENARIOS.map(scenario)]) {
        await page.keyboard.press('Tab')
        await expect(next).toBeFocused()
      }
    })

    test('chooses a scenario with Enter or Space, and keeps the focus on it', async ({ page }) => {
      await open(page, DEMO, 'dark')
      const { scenario, pressed } = parts(page)
      await expect(pressed).toHaveText('Answers')

      await scenario('Slow').focus()
      await page.keyboard.press('Enter')
      await expect(pressed).toHaveText('Slow')
      await expect(scenario('Slow')).toBeFocused()

      await scenario('Fails').focus()
      await page.keyboard.press('Space')
      await expect(pressed).toHaveText('Fails')
      await expect(scenario('Fails')).toBeFocused()
      expect(await cookie(page)).toBe('fails')
    })

    test('the example’s Try again comes before the scenarios', async ({ page }) => {
      await open(page, DEMO, 'dark')
      const { search, retry, scenario } = parts(page)
      await scenario('Fails').click()
      await searchFor(page, 'ma')
      await expect(retry).toBeVisible()
      await search.focus()
      for (const next of [retry, scenario('Answers')]) {
        await page.keyboard.press('Tab')
        await expect(next).toBeFocused()
      }
    })
  })
}

test.describe('desktop, each scenario', () => {
  test.use({ viewport: desktop.viewport, colorScheme: 'light' })

  test('Answers: the server answers as usual', async ({ page }) => {
    await open(page, DEMO, 'light')
    const { status, results } = parts(page)
    await searchFor(page, 'ma')
    await expect(status).toHaveText('2 found')
    await expect(results).toHaveText([/Marko Petrović/, /Ana Marković/])
  })

  test('Slow: the example says Searching for two seconds, then shows what was found', async ({
    page,
  }) => {
    await open(page, DEMO, 'light')
    const { scenario, status, results } = parts(page)
    await scenario('Slow').click()
    await searchFor(page, 'ni')
    const asked = Date.now()
    await expect(status).toHaveText('Searching')
    await expect(status).toHaveText('3 found', { timeout: SLOW_DELAY * 3 })
    // a quarter of a second for the last keystroke, and two for the server
    expect(Date.now() - asked).toBeGreaterThanOrEqual(SLOW_DELAY)
    await expect(results).toHaveCount(3)
  })

  test('Empty: the example says nobody matches', async ({ page }) => {
    await open(page, DEMO, 'light')
    const { scenario, status, results } = parts(page)
    await scenario('Empty').click()
    await searchFor(page, 'ma')
    await expect(status).toHaveText('No users match "ma".')
    await expect(results).toHaveCount(0)
  })

  test('Fails: the example says the search failed, and Try again asks again', async ({ page }) => {
    await open(page, DEMO, 'light')
    const { scenario, failed, retry, status } = parts(page)
    await scenario('Fails').click()
    await searchFor(page, 'ma')
    await expect(failed).toContainText('Search failed')
    await retry.click()
    await expect(failed).toContainText('Search failed')

    await scenario('Answers').click()
    await retry.click()
    await expect(failed).toHaveCount(0)
    await expect(status).toHaveText('2 found')
  })

  test('the example’s code needs nothing for it: the page alone answers as usual', async ({
    page,
  }) => {
    await open(page, ALONE, 'light')
    await searchFor(page, 'ma')
    await expect(parts(page).status).toHaveText('2 found')
  })
})

test.describe('desktop, what is kept and what is not', () => {
  test.use({ viewport: desktop.viewport, colorScheme: 'dark' })

  test('Reset starts the example again and keeps the scenario', async ({ page }) => {
    await open(page, DEMO, 'dark')
    const { scenario, pressed, reset, search, failed } = parts(page)
    await scenario('Fails').click()
    await searchFor(page, 'ma')
    await expect(failed).toBeVisible()

    await reset.click()
    await expect(search).toHaveValue('')
    await expect(failed).toHaveCount(0)
    await expect(pressed).toHaveText('Fails')
    await searchFor(page, 'ma')
    await expect(failed).toContainText('Search failed')
  })

  test('a reload starts on Answers', async ({ page }) => {
    await open(page, DEMO, 'dark')
    await parts(page).scenario('Fails').click()
    expect(await cookie(page)).toBe('fails')

    await page.reload()
    await waitForApp(page)
    await page.evaluate(() => document.fonts.ready)
    const { pressed, status } = parts(page)
    await expect(pressed).toHaveText('Answers')
    expect(await cookie(page)).toBe('answers')
    await searchFor(page, 'ma')
    await expect(status).toHaveText('2 found')
  })

  test('the cookie goes with the demo’s requests only, never with a page’s', async ({ page }) => {
    await open(page, DEMO, 'dark')
    await parts(page).scenario('Fails').click()

    /** Asks the server for a path from the page, as a request of its own would. */
    const sent = async (path: string) => {
      const [request] = await Promise.all([
        page.waitForRequest((request) => new URL(request.url()).pathname === path),
        page.evaluate((path) => fetch(path).then(({ status }) => status), path),
      ])
      return carried(request)
    }
    expect(await sent('/api/demos/user-search')).toBe('fails')
    expect(await sent('/')).toBeUndefined()
    expect(await sent(ALONE)).toBeUndefined()

    const reload = await page.reload()
    expect(await carried(reload!.request())).toBeUndefined()
  })

  test('a reload of an example that fetches as it starts is rendered on the server as usual', async ({
    page,
  }) => {
    await open(page, FETCHING, 'dark')
    const answer = page.locator('.fetching-example')
    await expect(answer).toHaveText('2 found')
    await parts(page).scenario('Fails').click()
    expect(await cookie(page)).toBe('fails')

    const reload = await page.reload()
    // the page as the server rendered it, before the app takes over
    expect(await reload!.text()).toContain('2 found')
    await expect(answer).toHaveText('2 found')
    await expect(parts(page).pressed).toHaveText('Answers')
  })

  test('another demo reached in the app on Fails is answered as usual as it starts', async ({
    page,
  }) => {
    await open(page, MANY, 'dark')
    await parts(page).scenario('Fails').click()
    expect(await cookie(page)).toBe('fails')

    const asked = page.waitForRequest((request) => request.url().includes('/api/demos/'))
    await page.getByRole('link', { name: 'An example that fetches as it starts' }).click()
    expect(await carried(await asked)).toBeUndefined()
    await expect(page.locator('.fetching-example')).toHaveText('2 found')
    await expect(parts(page).pressed).toHaveText('Answers')
    expect(await cookie(page)).toBe('answers')
  })

  test('another page is answered as usual, whether it is loaded or reached in the app', async ({
    page,
  }) => {
    await open(page, '/', 'dark')
    await page.getByRole('link', { name: 'Search as you type' }).click()
    await parts(page).scenario('Fails').click()
    expect(await cookie(page)).toBe('fails')

    // back to the home page, in the app: the demo leaves the page and takes its cookie with it
    await page.goBack()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('How I like to write Vue code')
    expect(await cookie(page)).toBeUndefined()

    await page.goForward()
    await expect(parts(page).pressed).toHaveText('Answers')
    await parts(page).scenario('Fails').click()
    await open(page, ALONE, 'dark')
    await searchFor(page, 'ma')
    await expect(parts(page).status).toHaveText('2 found')
  })
})

test.describe('phone, no layout shift', () => {
  test.use({ viewport: phone.viewport, isMobile: true, hasTouch: true, colorScheme: 'dark' })

  test('the text under the example starts at one place, in Preview, in Code and in every scenario', async ({
    page,
  }) => {
    await open(page, DEMO, 'dark')
    const { stage, bar, body, code, preview, scenario } = parts(page)
    const measure = async () => ({
      text: (await pageBox(body)).y,
      stage: (await pageBox(stage)).height,
    })
    const first = await measure()

    // the bar stands at the foot of the example, inside its panel
    const foot = await pageBox(bar)
    expect(foot.height).toBe(48)
    const { bottom } = await inner(stage)
    expect(foot.y + foot.height - (await page.evaluate(() => scrollY))).toBe(bottom)

    for (const name of SCENARIOS) {
      await scenario(name).click()
      await searchFor(page, 'ma')
      expect(await measure(), name).toEqual(first)
    }
    await code.click()
    expect(await measure()).toEqual(first)
    await preview.click()
    expect(await measure()).toEqual(first)
  })
})

for (const { name, viewport, isMobile, hasTouch } of WIDTHS) {
  test.describe(`${name}, the bar`, () => {
    test.use({ viewport, isMobile, hasTouch, colorScheme: 'light' })

    test('stands at the foot of the example, with its label and scenarios on the left gutter and one baseline', async ({
      page,
    }) => {
      await open(page, DEMO, 'light')
      const { stage, bar, label, scenarios, scenario } = parts(page)
      const box = await bar.boundingBox()
      expect(box!.height).toBe(48)
      const half = await inner(stage)
      expect(box!.y + box!.height).toBe(half.bottom)
      // four scenarios fit, at every width
      expect(await bar.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0)

      const group = await scenarios.boundingBox()
      if (viewport.width < 400) {
        // the label gives its room to the scenarios, and stays the group's name
        await expect(label).toBeHidden()
        expect(group!.x).toBe(half.left + 16)
      } else {
        await expect(label).toBeVisible()
        expect(await textStart(label)).toBe(half.left + 16)
        expect(await baseline(label)).toBe(await baseline(scenario('Answers')))
        expect(group!.x).toBeGreaterThan(box!.x + 16)
      }
      // the control lands on whole pixels, centered in the bar
      expect(group!.y - box!.y).toBe(8)
    })

    test('hides with the example while the code shows', async ({ page }) => {
      await open(page, DEMO, 'light')
      const { bar, code, preview } = parts(page)
      await code.click()
      await expect(bar).toBeHidden()
      await preview.click()
      await expect(bar).toBeVisible()
    })
  })
}

test.describe('phone, more scenarios than fit', () => {
  test.use({ viewport: phone.viewport, isMobile: true, hasTouch: true, colorScheme: 'dark' })

  test('scroll inside their bar, which brings the one in focus in, and the page does not move', async ({
    page,
  }) => {
    await open(page, MANY, 'dark')
    const { bar, scenario } = parts(page)
    expect(
      await bar.evaluate((element) => element.scrollWidth - element.clientWidth),
    ).toBeGreaterThan(0)
    expect(await page.evaluate(measureOverflow)).toEqual({ scroll: 0, sticking: [] })

    const last = scenario('Rate limited')
    await last.focus()
    const box = await last.boundingBox()
    expect(box!.x + box!.width).toBeLessThanOrEqual(phone.viewport.width)
    expect(await bar.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0)
    expect(await page.evaluate(() => scrollX)).toBe(0)
  })

  test('hands the example the scenario chosen, and Reset keeps it', async ({ page }) => {
    await open(page, MANY, 'dark')
    const { scenario, pressed, reset } = parts(page)
    const example = page.locator('.scenario-example')
    await expect(example).toHaveText('Scenario: answers')
    await scenario('Offline').click()
    await expect(example).toHaveText('Scenario: offline')
    await reset.click()
    await expect(pressed).toHaveText('Offline')
    await expect(example).toHaveText('Scenario: offline')
  })
})

for (const { name, viewport, isMobile, hasTouch } of WIDTHS) {
  for (const theme of THEMES) {
    test.describe(`${name}, ${theme}, the scenarios`, () => {
      test.use({ viewport, isMobile, hasTouch, colorScheme: theme })

      test('no scenario makes the page overflow sideways', async ({ page }) => {
        await open(page, DEMO, theme)
        const { scenario, status, failed } = parts(page)
        for (const scenarioName of SCENARIOS) {
          await scenario(scenarioName).click()
          await searchFor(page, 'ma')
          const shown =
            scenarioName === 'Fails'
              ? failed
              : status.filter({
                  hasText: { Answers: '2 found', Slow: 'Searching', Empty: 'No users match' }[
                    scenarioName
                  ],
                })
          await expect(shown).toBeVisible()
          expect(await page.evaluate(measureOverflow), scenarioName).toEqual({
            scroll: 0,
            sticking: [],
          })
        }
      })
    })
  }
}
