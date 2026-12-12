import { expect, test, type Frame, type Locator, type Page } from '@playwright/test'
import { colorModeMessage } from '../../shared/utils/color-mode.ts'
import { THEMES, VIEWPORTS, measureOverflow, open } from './pages.ts'

/*
 * The stage of the running example: Reset, the example that stops, the example that loads, how
 * the example sits in its panel, and a whole page in a frame. The pages under /fixtures/ are the
 * browser tests' own, from the layer in tests/fixtures/stage that their build adds.
 */

const DEMO = '/demos/search-as-you-type'
const STOPPED = '/fixtures/stopped-example'
const SLOW = '/fixtures/slow-example'
const CLIENT_ONLY = '/fixtures/client-only-example'
const LATE = '/fixtures/late-example'
const WHOLE_PAGE = '/fixtures/whole-page'
const FRAMED = '/fixtures/user-search'
/** One input as the example, set as the address ends: top, center or fill. */
const LAYOUT = '/fixtures/layout-'

/** How long an example may take before the stage says it is loading, as the design says. */
const LOADING_DELAY = 200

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

/** What the tests use of the app in a page: the globals Vue gives its components. */
interface App {
  config: {
    globalProperties: {
      $nuxt: { isHydrating: boolean }
      $router: { push: (to: string) => Promise<unknown> }
      $colorMode: { preference: string; value: string }
    }
  }
}

/** The element the app is mounted on, which holds the app once it runs. */
type Root = Element & { __vue_app__?: App }

/** Waits for the app to have taken the page over, a page of a tab or the page in a frame. */
const waitForApp = (page: Page | Frame) =>
  page.waitForFunction(
    () =>
      (document.querySelector('#__nuxt') as Root | null)?.__vue_app__?.config.globalProperties.$nuxt
        .isHydrating === false,
  )

/** Goes to another page of the app as a link does, in the page, once the app has taken it over. */
async function navigate(page: Page, path: string) {
  await waitForApp(page)
  await page.evaluate((to) => {
    const app = (document.querySelector('#__nuxt') as Root).__vue_app__!
    void app.config.globalProperties.$router.push(to)
  }, path)
}

/** Switches the theme as a theme button does: through the color mode of the app in the page. */
const switchTheme = (page: Page, preference: string) =>
  page.evaluate((to) => {
    const app = (document.querySelector('#__nuxt') as Root).__vue_app__!
    app.config.globalProperties.$colorMode.preference = to
  }, preference)

/** The theme the reader chose, as the color mode of the app in a page holds it. */
const preferenceIn = (page: Page | Frame) =>
  page.evaluate(
    () =>
      (document.querySelector('#__nuxt') as Root).__vue_app__!.config.globalProperties.$colorMode
        .preference,
  )

/**
 * Shows a theme in the page as the color mode does when the reader's choice follows the system and
 * the system switches: the page shows it, and remembers nothing.
 */
const showTheme = (page: Page, theme: string) =>
  page.evaluate((to) => {
    const app = (document.querySelector('#__nuxt') as Root).__vue_app__!
    app.config.globalProperties.$colorMode.value = to
  }, theme)

/** The theme a page shows, as the color mode of the app in it holds it. */
const themeIn = (page: Page | Frame) =>
  page.evaluate(
    () =>
      (document.querySelector('#__nuxt') as Root).__vue_app__!.config.globalProperties.$colorMode
        .value,
  )

/** What the site remembers in the browser: all it stores in a tab, and its cookies. */
const rememberedIn = async (page: Page) => ({
  storage: await page.evaluate(() => ({ ...localStorage })),
  cookies: await page.context().cookies(),
})

/** What watchFrames() keeps of a page in a frame. */
interface Watched {
  /** The classes of its <html> as its body starts: after its head scripts, before the app runs. */
  firstPaint?: string[]
  /** What it stored, as [key, value]. */
  stored: [string, string][]
}

/** Starts the record of a page in a frame, before any of its scripts, with what it stores. */
function watchStorage() {
  if (window.self === window.top) return
  const watched: Watched = { stored: [] }
  Object.assign(window, { watched })
  const { setItem } = Storage.prototype
  Storage.prototype.setItem = function (key: string, value: string) {
    watched.stored.push([key, value])
    setItem.call(this, key, value)
  }
}

/** Keeps the theme of a page in a frame as its body starts, once all its head scripts have run. */
function watchFirstPaint() {
  const { watched } = window as Window & { watched?: Watched }
  if (watched) watched.firstPaint = [...document.documentElement.classList]
}

/**
 * Has the page FRAMED, in a frame, keep the theme of its first paint and what it stores: its
 * document comes with a script of the test's first in its <head>, and another first in its <body>.
 */
const watchFrames = (page: Page) =>
  page.route(`**${FRAMED}`, async (route) => {
    const response = await route.fetch()
    const body = (await response.text())
      .replace(/<head[^>]*>/, (head) => `${head}<script>(${watchStorage})()</script>`)
      .replace(/<body[^>]*>/, (tag) => `${tag}<script>(${watchFirstPaint})()</script>`)
    await route.fulfill({ response, body })
  })

/** What watchFrames() kept of the page in a frame. */
const watchedIn = (page: Frame) =>
  page.evaluate(() => (window as Window & { watched?: Watched }).watched)

/** Where the color mode remembers the reader's choice. */
const COLOR_MODE_KEY = 'nuxt-color-mode'

/** The page in the frame the locator finds. */
const pageIn = async (frame: Locator) => (await (await frame.elementHandle())!.contentFrame())!

/** What a test sends a page last, to know the page has been given all that came before it. */
const LAST = 'last'

/**
 * Has a page wait for the message LAST, and gives what waits for it. A window is given what one
 * window sends it in the order it was sent.
 */
async function waitForLast(page: Page | Frame) {
  await page.evaluate((last) => {
    const given = new Promise<void>((resolve) =>
      addEventListener('message', ({ data }) => {
        if (data === last) resolve()
      }),
    )
    Object.assign(window, { given })
  }, LAST)
  return () => page.evaluate(() => (window as Window & { given?: Promise<void> }).given)
}

/** Sends the page in the page's one frame what is given, in that order, from this site. */
const sendToFrame = (page: Page, messages: unknown[], origin?: string) =>
  page.evaluate(
    ({ messages, origin }) => {
      const frame = document.querySelector('iframe')!.contentWindow!
      for (const message of messages) frame.postMessage(message, origin ?? location.origin)
    },
    { messages, origin },
  )

/** The times of the frames, as the probe of watchLoading() saw them. */
interface Seen {
  /**
   * The first frame the example's panel showed nothing of the example: it was not in the page
   * yet, or it was there with nothing rendered, no element and no words.
   */
  empty?: number
  /** The first frame "Loading example" showed. */
  shown?: number
}

/**
 * Watches every frame of the page from its very start, before the app runs, for when the
 * example's panel first shows nothing of the example, and when "Loading example" first shows.
 */
const watchLoading = (page: Page) =>
  page.addInitScript(() => {
    const seen: Seen = {}
    Object.assign(window, { seen })
    const look = (time: number) => {
      const panel = document.querySelector('.demo-stage')
      const example = panel?.querySelector(':scope > .demo-stage__example')
      if (panel && (!example || (!example.childElementCount && !example.textContent?.trim())))
        seen.empty ??= time
      const words = [...document.querySelectorAll('.demo-stage *')].find(
        (element) => element.textContent === 'Loading example',
      )
      if (words?.checkVisibility({ visibilityProperty: true })) seen.shown ??= time
      requestAnimationFrame(look)
    }
    requestAnimationFrame(look)
  })

/** What the probe of watchLoading() has seen so far. */
const seen = (page: Page) => page.evaluate(() => (window as Window & { seen?: Seen }).seen!)

/** Has the probe of watchLoading() forget what it has seen, to watch what comes next. */
const forget = (page: Page) =>
  page.evaluate(() => {
    const { seen } = window as Window & { seen?: Seen }
    delete seen!.empty
    delete seen!.shown
  })

/**
 * Checks that "Loading example" showed only once the example had been loading for 200 ms, to
 * within the millisecond the browser rounds the time of a frame to.
 */
async function expectLoadingDelayed(page: Page) {
  const { empty, shown } = await seen(page)
  expect(shown! - empty!).toBeGreaterThanOrEqual(LOADING_DELAY - 1)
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

  test('says it is loading in the middle of the panel, from 200 ms until the example has started', async ({
    page,
  }) => {
    await watchLoading(page)
    await open(page, SLOW, 'dark')
    const { reset, loading, stage } = parts(page)
    const started = stage.locator('.slow-example')
    await expect(started).toBeVisible()
    await waitForApp(page)
    await forget(page)

    await reset.click()
    await expect(started).toHaveCount(0)
    await expect(loading).toBeVisible()
    const [panel, words] = [
      await stage.locator('.demo-stage').boundingBox(),
      await loading.boundingBox(),
    ]
    expect(Math.abs(words!.x + words!.width / 2 - (panel!.x + panel!.width / 2))).toBeLessThan(1)
    expect(Math.abs(words!.y + words!.height / 2 - (panel!.y + panel!.height / 2))).toBeLessThan(1)
    // a screen reader reads it too
    await expect(stage.locator('.demo-stage')).toMatchAriaSnapshot('- paragraph: Loading example')

    await expect(started).toBeVisible()
    await expect(loading).toHaveCount(0)
    await expectLoadingDelayed(page)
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

  test('says a client-only example reached from another page is loading, from 200 ms until it has loaded, and again after Reset', async ({
    page,
  }) => {
    // the example's own file arrives late
    await page.route('**/_nuxt/*.js', async (route) => {
      const response = await route.fetch()
      if ((await response.text()).includes('The late example has loaded.'))
        await new Promise((resolve) => setTimeout(resolve, 1500))
      await route.fulfill({ response })
    })
    await watchLoading(page)
    await open(page, DEMO, 'dark')
    await navigate(page, LATE)
    const { loading, stage, reset } = parts(page)
    const late = stage.getByText('The late example has loaded.')

    await expect(loading).toBeVisible()
    await expect(late).toHaveCount(0)
    const [panel, words] = [
      await stage.locator('.demo-stage').boundingBox(),
      await loading.boundingBox(),
    ]
    expect(Math.abs(words!.x + words!.width / 2 - (panel!.x + panel!.width / 2))).toBeLessThan(1)
    expect(Math.abs(words!.y + words!.height / 2 - (panel!.y + panel!.height / 2))).toBeLessThan(1)
    await expect(stage.locator('.demo-stage')).toMatchAriaSnapshot('- paragraph: Loading example')

    await expect(late).toBeVisible()
    await expect(loading).toHaveCount(0)
    await expectLoadingDelayed(page)

    // its file is in already, and it takes its time to start again
    await forget(page)
    await reset.click()
    await expect(late).toHaveCount(0)
    await expect(loading).toBeVisible()
    await expect(late).toBeVisible()
    await expect(loading).toHaveCount(0)
    await expectLoadingDelayed(page)
  })

  test('never says an example whose root is an input is loading, before or after the app takes over', async ({
    page,
  }) => {
    // the app's scripts arrive late, so the page stays as the server sent it for a while
    await page.route('**/_nuxt/*.js', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1500))
      await route.continue()
    })
    await watchLoading(page)
    await page.goto(`${LAYOUT}center`, { waitUntil: 'commit' })
    const { loading } = parts(page)
    await expect(page.getByRole('textbox', { name: 'Name' })).toBeVisible()

    await waitForApp(page)
    // the stage has looked at the example, and has nothing more to say
    await expect(loading).toHaveCount(0)
    expect((await seen(page)).shown).toBeUndefined()
  })
})

for (const { name, viewport, isMobile, hasTouch } of [desktop, phone]) {
  test.describe(`${name}, the layout`, () => {
    test.use({ viewport, isMobile, hasTouch, colorScheme: 'dark' })

    /** The padding at the top of the panel, the design system's 32 px, or 24 px below 64rem. */
    const padding = name === 'desktop' ? 32 : 24

    /** The boxes of the example's panel and of the example in it. */
    const boxes = async (page: Page, example: Locator) => ({
      panel: (await page.locator('.demo-stage').boundingBox())!,
      example: (await example.boundingBox())!,
    })

    /** How far the example is from the middle of its panel, sideways and down. */
    const offCenter = ({ panel, example }: Awaited<ReturnType<typeof boxes>>) => ({
      x: Math.abs(example.x + example.width / 2 - (panel.x + panel.width / 2)),
      y: Math.abs(example.y + example.height / 2 - (panel.y + panel.height / 2)),
    })

    test('sets the example at the top by default, centered sideways', async ({ page }) => {
      await open(page, DEMO, 'dark')
      const measured = await boxes(page, page.getByRole('search'))
      expect(Math.abs(measured.example.y - measured.panel.y - padding)).toBeLessThan(1)
      expect(offCenter(measured).x).toBeLessThan(1)
    })

    test('sets the example in the middle with center', async ({ page }) => {
      await open(page, `${LAYOUT}center`, 'dark')
      const measured = await boxes(page, page.getByRole('textbox', { name: 'Name' }))
      expect(offCenter(measured).x).toBeLessThan(1)
      expect(offCenter(measured).y).toBeLessThan(1)
    })

    test('makes the example as big as its panel with fill', async ({ page }) => {
      await open(page, `${LAYOUT}fill`, 'dark')
      const { panel, example } = await boxes(page, page.getByRole('textbox', { name: 'Name' }))
      expect(example).toEqual(panel)
    })
  })
}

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

    await switchTheme(page, 'light')
    await expect(page.locator('html')).toHaveClass('light')
    await expect(framed.locator('html')).toHaveClass('light')
    // the page in the frame was not loaded again: what was typed is still there
    await expect(framed.getByRole('searchbox')).toHaveValue('ma')
  })

  test('keeps the theme of the page around it when another tab of the site switches', async ({
    page,
    context,
  }) => {
    await open(page, WHOLE_PAGE, 'dark')
    const { frame, reset, status } = parts(page)
    const framed = frame.contentFrame()
    await expect(framed.locator('html')).toHaveClass('dark')
    const inFrame = await pageIn(frame)
    for (const target of [page, inFrame]) await waitForApp(target)
    const before = { page: await preferenceIn(page), frame: await preferenceIn(inFrame) }
    // the browser tells the page in the frame of the other tab's choice: once it has, it is heard
    await inFrame.evaluate(() => {
      const told = new Promise<void>((resolve) =>
        addEventListener('storage', ({ newValue }) => {
          if (newValue === 'light') resolve()
        }),
      )
      Object.assign(window, { told })
    })

    const other = await context.newPage()
    await open(other, DEMO, 'dark')
    await waitForApp(other)
    await switchTheme(other, 'light')
    await expect(other.locator('html')).toHaveClass('light')
    await inFrame.evaluate(() => (window as Window & { told?: Promise<void> }).told)
    expect({ page: await preferenceIn(page), frame: await preferenceIn(inFrame) }).toEqual(before)
    await expect(page.locator('html')).toHaveClass('dark')
    await expect(framed.locator('html')).toHaveClass('dark')

    // loaded again, it finds the other tab's choice remembered, and shows the page's theme instead
    await reset.click()
    await expect(status).toHaveText('Example reset')
    await expect(framed.locator('html')).toHaveClass('dark')
    expect(await preferenceIn(await pageIn(frame))).toBe('light')
  })

  test('shows the theme of the page around it without remembering it, as it loads, is reset and follows', async ({
    page,
  }) => {
    // the reader chose light, and the page around the frame shows dark
    await watchFrames(page)
    await page.goto(FRAMED)
    // once the color mode has saved the choice it started with, as it does when the page is idle
    await page.waitForFunction((key) => localStorage.getItem(key) !== null, COLOR_MODE_KEY)
    await page.evaluate((key) => localStorage.setItem(key, 'light'), COLOR_MODE_KEY)
    await open(page, WHOLE_PAGE, 'light')
    const { frame, reset, status } = parts(page)
    const framed = frame.contentFrame()
    await waitForApp(page)
    await showTheme(page, 'dark')
    await expect(page.locator('html')).toHaveClass('dark')
    await expect(framed.locator('html')).toHaveClass('dark')
    const before = await rememberedIn(page)
    expect(before.storage[COLOR_MODE_KEY]).toBe('light')

    // loaded again, it remembers light and shows dark from its first paint, past the time the color
    // mode saves a choice
    await reset.click()
    await expect(status).toHaveText('Example reset')
    await expect(framed.locator('html')).toHaveClass('dark')
    const inFrame = await pageIn(frame)
    const { firstPaint } = (await watchedIn(inFrame))!
    expect(firstPaint).toContain('dark')
    expect(firstPaint).not.toContain('light')
    // the color mode saves the choice it found again once the page is idle, and nothing more
    await expect
      .poll(async () => (await watchedIn(inFrame))!.stored)
      .toEqual([[COLOR_MODE_KEY, 'light']])
    await expect(framed.locator('html')).toHaveClass('dark')
    expect(await preferenceIn(inFrame)).toBe('light')

    // and it follows the page around it both ways
    await showTheme(page, 'light')
    await expect(framed.locator('html')).toHaveClass('light')
    await expect(framed.locator('html')).not.toHaveClass('dark')
    await showTheme(page, 'dark')
    await expect(framed.locator('html')).toHaveClass('dark')
    await expect(framed.locator('html')).not.toHaveClass('light')
    expect(await themeIn(inFrame)).toBe('dark')

    expect(await rememberedIn(page)).toEqual(before)
    expect(await inFrame.evaluate(() => ({ ...localStorage }))).toEqual(before.storage)
  })

  test('takes a theme only from the page around it, in the shape it sends', async ({ page }) => {
    await open(page, WHOLE_PAGE, 'dark')
    const { frame } = parts(page)
    const framed = frame.contentFrame()
    const inFrame = await pageIn(frame)
    for (const target of [page, inFrame]) await waitForApp(target)
    const before = await themeIn(inFrame)
    expect(before).toBe('dark')
    const light = colorModeMessage('light')

    // from the page in the frame itself
    let given = await waitForLast(inFrame)
    await inFrame.evaluate(
      ({ light, last }) => {
        postMessage(light, location.origin)
        postMessage(last, location.origin)
      },
      { light, last: LAST },
    )
    await given()
    expect(await themeIn(inFrame)).toBe(before)

    // from the page around it, in other shapes
    given = await waitForLast(inFrame)
    await sendToFrame(page, [
      'light',
      { ...light, type: 'theme' },
      { ...light, theme: 1 },
      { ...light, theme: 'system' },
      { type: light.type, preference: 'light' },
      LAST,
    ])
    await given()
    expect(await themeIn(inFrame)).toBe(before)
    await expect(framed.locator('html')).toHaveClass('dark')

    // and from the page around it, as it sends it
    await sendToFrame(page, [light])
    await expect(framed.locator('html')).toHaveClass('light')
  })

  test('takes no theme from a page of another site around it', async ({ page, baseURL }) => {
    // a page of no site, with the page in a frame
    await page.setContent(`<iframe src="${baseURL}${FRAMED}"></iframe>`)
    expect(await page.evaluate(() => location.origin)).not.toBe(new URL(baseURL!).origin)
    await expect(page.frameLocator('iframe').getByRole('searchbox')).toBeVisible()
    const inFrame = await pageIn(page.locator('iframe'))
    await waitForApp(inFrame)
    const before = await themeIn(inFrame)

    const given = await waitForLast(inFrame)
    await sendToFrame(page, [colorModeMessage('light'), LAST], '*')
    await given()
    expect(await themeIn(inFrame)).toBe(before)
    await expect(page.frameLocator('iframe').locator('html')).toHaveClass('dark')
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
