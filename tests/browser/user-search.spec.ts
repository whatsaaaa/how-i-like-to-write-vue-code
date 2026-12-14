import { expect, test } from '@playwright/test'
import { VIEWPORTS, open } from './pages.ts'

const PATH = '/fixtures/search-as-you-type'

/**
 * A term with no place to break, such as a pasted address, matches nobody, and the line that says
 * so quotes it. The example keeps its column all the same: the field stays as wide as the form,
 * and the panel of the example does not scroll sideways.
 */
for (const { name, viewport, isMobile, hasTouch } of VIEWPORTS) {
  test.describe(name, () => {
    test.use({ viewport, isMobile, hasTouch, colorScheme: 'light' })

    test('a long term without spaces keeps the example in its column', async ({ page }) => {
      await open(page, PATH, 'light')
      const search = page.getByRole('search')
      const field = search.getByRole('searchbox')
      await field.fill('x'.repeat(120))
      await expect(search.getByRole('status')).toContainText('No users match')

      const form = await search.boundingBox()
      const input = await field.boundingBox()
      expect(input!.x + input!.width).toBeLessThanOrEqual(form!.x + form!.width)
      const stage = page.locator('.demo-stage')
      expect(await stage.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0)
    })
  })
}
