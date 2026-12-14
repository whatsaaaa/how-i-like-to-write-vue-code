import { expect, test, type Locator, type Page } from '@playwright/test'
import { THEMES, VIEWPORTS, measureOverflow, open } from './pages.ts'

const PATH = '/fixtures/search-as-you-type'

/** The example's files, in the order of their tabs. */
const FILES = [
  'useUserSearch.ts',
  'UserSearch.vue',
  'users.api.ts',
  'user.ts',
  'user-search.ts',
] as const

const phone = VIEWPORTS.find(({ name }) => name === 'phone')!
const desktop = VIEWPORTS.find(({ name }) => name === 'desktop')!

/** The widths the code is checked at: a phone, a tablet, one column short of 64rem, two halves. */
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
  const tablist = stage.getByRole('tablist', { name: 'Files' })
  return {
    stage,
    viewSwitch: stage.getByRole('group', { name: 'View' }),
    preview: stage.getByRole('button', { name: 'Preview' }),
    code: stage.getByRole('button', { name: 'Code' }),
    tablist,
    tabs: tablist.getByRole('tab'),
    tab: (name: string) => tablist.getByRole('tab', { name, exact: true }),
    copy: stage.locator('.demo-copy-button'),
    panel: stage.getByRole('tabpanel'),
    path: stage.locator('.demo-code__path'),
    pre: stage.locator('.demo-code__code pre'),
    status: stage.locator(':scope > [role="status"]'),
    search: stage.getByRole('searchbox'),
    body: page.locator('.demo-showcase__body'),
  }
}

/** The query of the address the browser shows. */
const query = (page: Page) => new URL(page.url()).search

/** An element's box on the page, from the top of the document. */
const pageBox = (locator: Locator) =>
  locator.evaluate((element) => {
    const { x, y, width, height } = element.getBoundingClientRect()
    return { x, y: y + scrollY, width, height }
  })

/** Where the first character of an element's text starts and where its last one ends. */
const textEdges = (locator: Locator) =>
  locator.evaluate((element) => {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
    const texts: Text[] = []
    while (walker.nextNode())
      if (walker.currentNode.textContent!.trim()) texts.push(walker.currentNode as Text)
    const first = texts[0]!
    const last = texts.at(-1)!
    const range = document.createRange()
    const start = first.textContent!.search(/\S/)
    range.setStart(first, start)
    range.setEnd(first, start + 1)
    const left = range.getBoundingClientRect().left
    const end = last.textContent!.trimEnd().length
    range.setStart(last, end - 1)
    range.setEnd(last, end)
    return { left, right: range.getBoundingClientRect().right }
  })

for (const { name, viewport, isMobile, hasTouch } of [desktop, phone]) {
  test.describe(`${name}, the keyboard`, () => {
    test.use({ viewport, isMobile, hasTouch, colorScheme: 'dark' })

    test('walks the switch, the file tabs, Copy and the code, and the address follows', async ({
      page,
    }) => {
      await open(page, PATH, 'dark')
      const { preview, code, tab, copy, panel } = parts(page)

      await preview.focus()
      await page.keyboard.press('Tab')
      await expect(code).toBeFocused()
      await page.keyboard.press('Space')
      await expect(code).toHaveAttribute('aria-pressed', 'true')
      await expect(preview).toHaveAttribute('aria-pressed', 'false')
      await expect(panel).toBeVisible()
      await expect.poll(() => query(page)).toBe('?view=code&file=useUserSearch.ts')

      // only the current tab is in the tab order
      await page.keyboard.press('Tab')
      await expect(tab('useUserSearch.ts')).toBeFocused()

      for (const [key, file] of [
        ['ArrowRight', 'UserSearch.vue'],
        ['End', 'user-search.ts'],
        ['Home', 'useUserSearch.ts'],
        ['ArrowLeft', 'user-search.ts'],
        ['ArrowRight', 'useUserSearch.ts'],
      ] as const) {
        await page.keyboard.press(key)
        await expect(tab(file)).toBeFocused()
        await expect(tab(file)).toHaveAttribute('aria-selected', 'true')
        await expect(panel).toHaveAccessibleName(file)
        await expect.poll(() => query(page)).toBe(`?view=code&file=${file}`)
      }

      await page.keyboard.press('Tab')
      await expect(copy).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(panel).toBeFocused()

      await preview.focus()
      await page.keyboard.press('Enter')
      await expect(preview).toHaveAttribute('aria-pressed', 'true')
      await expect(panel).toBeHidden()
      await expect.poll(() => query(page)).toBe('')
    })
  })
}

test.describe('desktop, the example and its code', () => {
  test.use({ viewport: desktop.viewport, colorScheme: 'light' })

  test('the example keeps its state while the code shows', async ({ page }) => {
    await open(page, PATH, 'light')
    const { preview, code, search, panel } = parts(page)
    await search.fill('ma')
    await expect(page.getByRole('search').getByRole('listitem').first()).toBeVisible()

    await code.click()
    await expect(search).toBeHidden()
    await expect(panel).toBeVisible()
    await preview.click()
    await expect(search).toHaveValue('ma')
    await expect(page.getByRole('search').getByRole('listitem').first()).toBeVisible()
  })

  test('a link opens the file it names, and an unknown file opens the first', async ({ page }) => {
    await open(page, `${PATH}?view=code&file=users.api.ts`, 'light')
    const { tab, panel } = parts(page)
    await expect(tab('users.api.ts')).toHaveAttribute('aria-selected', 'true')
    await expect(panel).toHaveAccessibleName('users.api.ts')

    await open(page, `${PATH}?view=code&file=gone.ts#files`, 'light')
    await expect(tab('useUserSearch.ts')).toHaveAttribute('aria-selected', 'true')
    // the address is written once the element has read it, which may be after the tab shows
    await expect
      .poll(() => new URL(page.url()).search + new URL(page.url()).hash)
      .toBe('?view=code&file=useUserSearch.ts#files')
  })

  test('the address is replaced, so Back leaves the page', async ({ page }) => {
    await open(page, '/', 'light')
    // reached in the app, as a link would: the page has none on the home page
    await page.evaluate(
      (path) =>
        (
          document.querySelector('#__nuxt') as Element & {
            __vue_app__: {
              config: { globalProperties: { $router: { push: (to: string) => void } } }
            }
          }
        ).__vue_app__.config.globalProperties.$router.push(path),
      PATH,
    )
    await page.waitForURL(`**${PATH}`)
    const { code, tab } = parts(page)
    await code.click()
    await tab('user.ts').click()
    await expect.poll(() => query(page)).toBe('?view=code&file=user.ts')
    await page.goBack()
    await page.waitForURL((url) => url.pathname === '/')
  })

  test('each file opens where it was left, and the code again on the file shown last', async ({
    page,
  }) => {
    await open(page, `${PATH}?view=code&file=UserSearch.vue`, 'light')
    const { preview, code, tab, panel } = parts(page)
    await panel.evaluate((element) => element.scrollTo(0, 300))

    await tab('user.ts').click()
    expect(await panel.evaluate((element) => element.scrollTop)).toBe(0)
    await tab('UserSearch.vue').click()
    expect(await panel.evaluate((element) => element.scrollTop)).toBe(300)

    await preview.click()
    await code.click()
    await expect(tab('UserSearch.vue')).toHaveAttribute('aria-selected', 'true')
    expect(await panel.evaluate((element) => element.scrollTop)).toBe(300)
  })

  test('the tab, Copy and the code draw their focus rings inside themselves', async ({ page }) => {
    await open(page, `${PATH}?view=code`, 'light')
    const { code, tab, copy, panel } = parts(page)
    await code.focus()
    for (const part of [tab('useUserSearch.ts'), copy, panel]) {
      await page.keyboard.press('Tab')
      await expect(part).toBeFocused()
      expect(await part.evaluate((element) => getComputedStyle(element).outlineOffset)).toBe('-2px')
    }
  })

  test('the path stays at the left edge while a long line is scrolled to', async ({ page }) => {
    await open(page, `${PATH}?view=code&file=UserSearch.vue`, 'light')
    const { panel, path } = parts(page)
    const before = await path.boundingBox()
    const scrolled = await panel.evaluate((element) => {
      element.scrollTo(200, 0)
      return element.scrollLeft
    })
    expect(scrolled).toBeGreaterThan(0)
    expect((await path.boundingBox())!.x).toBe(before!.x)
  })
})

test.describe('the code stays dark', () => {
  for (const theme of THEMES) {
    test.describe(theme, () => {
      test.use({ viewport: desktop.viewport, colorScheme: theme })

      test(`in the ${theme} theme it is the dark theme's code block`, async ({ page }) => {
        await open(page, `${PATH}?view=code`, theme)
        const [code, dark] = await page.locator('.demo-code').evaluate((element) => {
          // a code block of the dark theme, to compare with
          const probe = document.createElement('div')
          probe.dataset.theme = 'dark'
          probe.style.background = 'var(--ws-code-bg)'
          probe.style.color = 'var(--ws-code-text)'
          document.body.append(probe)
          const colors = (style: CSSStyleDeclaration) => [style.backgroundColor, style.color]
          const result = [colors(getComputedStyle(element)), colors(getComputedStyle(probe))]
          probe.remove()
          return result
        })
        expect(code).toEqual(dark)
      })
    })
  }
})

for (const { name, viewport, isMobile, hasTouch } of [desktop, phone]) {
  test.describe(`${name}, the gutters`, () => {
    test.use({ viewport, isMobile, hasTouch, colorScheme: 'dark' })

    test('the switch, the first file, the path and the code share the left gutter, and Copy ends on the right one', async ({
      page,
    }) => {
      await open(page, `${PATH}?view=code&file=UserSearch.vue`, 'dark')
      const { stage, viewSwitch, tabs, path, pre, copy } = parts(page)
      const half = await stage.evaluate((element) => {
        const box = element.getBoundingClientRect()
        const style = getComputedStyle(element)
        return {
          left: box.left + Number.parseFloat(style.borderLeftWidth),
          right: box.right - Number.parseFloat(style.borderRightWidth),
        }
      })
      const gutter = 16
      expect((await viewSwitch.boundingBox())!.x).toBe(half.left + gutter)
      expect((await textEdges(tabs.first())).left).toBe(half.left + gutter)
      expect((await textEdges(path)).left).toBe(half.left + gutter)
      expect((await textEdges(pre)).left).toBe(half.left + gutter)
      expect((await textEdges(copy)).right).toBe(half.right - gutter)
    })
  })
}

test.describe('phone, the row of files', () => {
  test.use({ ...phone, colorScheme: 'dark' })

  test('scrolls inside itself, brings the current tab in, and nothing else moves', async ({
    page,
  }) => {
    await open(page, `${PATH}?view=code`, 'dark')
    const { tablist, tab } = parts(page)
    const row = tablist.locator('..')
    expect(await row.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true)

    await page.evaluate(() => window.scrollTo(0, 200))
    await tab('useUserSearch.ts').focus()
    for (const [key, file] of [
      ['End', 'user-search.ts'],
      ['Home', 'useUserSearch.ts'],
      ['ArrowLeft', 'user-search.ts'],
    ] as const) {
      await page.keyboard.press(key)
      // A row scrolls by whole pixels and the labels are a fraction of one wide: the tab may stand
      // less than a pixel past the end of the row it ends
      const [rowBox, tabBox] = [await row.boundingBox(), await tab(file).boundingBox()]
      expect(tabBox!.x).toBeGreaterThanOrEqual(rowBox!.x)
      expect(tabBox!.x + tabBox!.width).toBeLessThan(rowBox!.x + rowBox!.width + 1)
      expect(await page.evaluate(() => [scrollX, scrollY])).toEqual([0, 200])
    }
  })

  test('the text under the example starts at one place, whatever shows', async ({ page }) => {
    await open(page, PATH, 'dark')
    const { preview, code, tab, stage, body } = parts(page)
    const measure = async () => ({
      text: (await pageBox(body)).y,
      stage: (await pageBox(stage)).height,
    })
    const first = await measure()

    await code.click()
    expect(await measure()).toEqual(first)
    for (const file of FILES) {
      await tab(file).click()
      expect(await measure(), file).toEqual(first)
    }
    await preview.click()
    expect(await measure()).toEqual(first)
  })
})

for (const { name, viewport, isMobile, hasTouch } of WIDTHS) {
  for (const theme of THEMES) {
    test.describe(`${name}, ${theme}, the code open`, () => {
      test.use({ viewport, isMobile, hasTouch, colorScheme: theme })

      test('no file makes the page overflow sideways', async ({ page }) => {
        for (const file of FILES) {
          await open(page, `${PATH}?view=code&file=${file}`, theme)
          await expect(parts(page).panel).toHaveAccessibleName(file)
          expect(await page.evaluate(measureOverflow), file).toEqual({ scroll: 0, sticking: [] })
        }
      })
    })
  }
}

test.describe('Copy', () => {
  test.use({ viewport: desktop.viewport, colorScheme: 'dark' })

  test('copies the file shown, whole, and says so for two seconds', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await open(page, `${PATH}?view=code&file=users.api.ts`, 'dark')
    const { copy, pre, status } = parts(page)
    await copy.click()
    await expect(copy).toHaveText('Copied')
    await expect(status).toHaveText('Copied users.api.ts')
    const copied = await page.evaluate(() => navigator.clipboard.readText())
    expect(copied).toBe(`${await pre.textContent()}\n`)
    await expect(copy).toHaveText('Copy', { timeout: 3000 })
  })

  test('says when the clipboard refuses', async ({ page }) => {
    await page.addInitScript(() => {
      navigator.clipboard.writeText = () =>
        Promise.reject(new DOMException('Write permission denied.', 'NotAllowedError'))
    })
    await open(page, `${PATH}?view=code&file=users.api.ts`, 'dark')
    const { copy, status } = parts(page)
    await copy.click()
    await expect(copy).toHaveText('Copy failed')
    await expect(status).toHaveText('Could not copy users.api.ts')
    await expect(copy).toHaveText('Copy', { timeout: 3000 })
  })
})
