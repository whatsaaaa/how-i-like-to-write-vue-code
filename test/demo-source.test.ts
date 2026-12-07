import { readFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { cutRegions, demoSourcePlugin, readSource } from '../modules/demo-source'

const rootDir = fileURLToPath(new URL('..', import.meta.url))
const fixtures = join(rootDir, 'test/fixtures/demo-source')
const fixture = (name: string) => join(fixtures, name)

/** What the ?source import of a fixture gives, through the plugin's two hooks as Vite calls them. */
async function importSource(name: string) {
  const plugin = demoSourcePlugin(rootDir)
  const context = {
    resolve: async (id: string, importer: string) => ({ id: resolve(dirname(importer), id) }),
    addWatchFile: () => {},
  }
  const id = await plugin.resolveId.call(context as never, `./${name}?source`, fixture('page.vue'))
  if (!id) throw new Error(`${name}?source did not resolve`)
  const module = await plugin.load.call(context as never, id)
  if (!module) throw new Error(`${id} did not load`)

  return { id, source: JSON.parse(module.replace(/^export default /, '')) as DemoSource }
}

describe('the ?source import', () => {
  it('gives the file as it is when it has no regions', async () => {
    const { source } = await importSource('plain.ts')

    expect(source).toMatchObject({
      name: 'plain.ts',
      path: 'test/fixtures/demo-source/plain.ts',
      lang: 'ts',
      code: await readFile(fixture('plain.ts'), 'utf8'),
      regions: {},
    })
    expect(source.html).toMatch(/^<pre class="shiki /)
    expect(source.html).toContain('greet')
  })

  it('resolves a .vue file to an id that does not end in .vue', async () => {
    const { id, source } = await importSource('ClickCounter.vue')

    expect(id).toContain(fixture('ClickCounter.vue'))
    expect(id).not.toMatch(/\.vue$/)
    expect(source.lang).toBe('vue')
  })

  it('leaves other imports to the other plugins', async () => {
    const plugin = demoSourcePlugin(rootDir)

    await expect(
      plugin.resolveId.call({} as never, './plain.ts', fixture('page.vue')),
    ).resolves.toBeUndefined()
    await expect(plugin.load.call({} as never, fixture('plain.ts'))).resolves.toBeUndefined()
  })

  it('takes the marker lines out of the shown file and keeps the rest as it is', async () => {
    const { source } = await importSource('regions.ts')
    const file = await readFile(fixture('regions.ts'), 'utf8')

    expect(source.code).not.toContain('#region')
    expect(source.code).not.toContain('#endregion')
    expect(source.code).toBe(
      file
        .split('\n')
        .filter((line) => !line.includes('#region') && !line.includes('#endregion'))
        .join('\n'),
    )
    expect(source.html).not.toContain('#region')
  })

  it('cuts a region out without its indent', async () => {
    const { source } = await importSource('regions.ts')

    expect(source.regions.increment?.code).toBe(
      [
        'function increment() {',
        '  counter.count += 1',
        '',
        '  console.info(counter.count)',
        '}',
      ].join('\n'),
    )
    expect(source.regions.log?.code).toBe('console.info(counter.count)')
    expect(source.regions.types?.code).toBe(
      ['export interface Counter {', '  count: number', '}'].join('\n'),
    )
    expect(source.regions.increment?.html).toMatch(/^<pre class="shiki /)
    expect(source.regions.increment?.html).not.toContain('#region')
  })

  it("highlights a .vue file's region in the language of its block", async () => {
    const { source } = await importSource('ClickCounter.vue')

    expect(Object.keys(source.regions)).toEqual(['increment', 'button', 'style'])
    expect(source.regions.button?.code).toMatch(/^<button type="button"/)
    expect(source.regions.style?.code).toMatch(/^\.counter \{/)
    for (const region of Object.values(source.regions)) {
      // Each region is colored by its block's grammar, so its tokens carry more than one color.
      expect(new Set(region.html.match(/color:#\w+/g)).size).toBeGreaterThan(1)
    }
  })
})

describe('cutRegions', () => {
  it('reads the three comment styles editors fold', () => {
    const text = [
      '// #region a',
      '1',
      '// #endregion',
      '<!-- #region b -->',
      '2',
      '<!-- #endregion b -->',
      '/* #region c */',
      '3',
      '/* #endregion */',
    ].join('\n')

    expect(cutRegions(text, 'vue')).toEqual({
      code: '1\n2\n3',
      regions: {
        a: { code: '1', language: 'vue' },
        b: { code: '2', language: 'vue' },
        c: { code: '3', language: 'vue' },
      },
    })
  })

  it('keeps a comment that only mentions a region', () => {
    const text = 'const a = 1 // #region a\n// a #region is folded'

    expect(cutRegions(text, 'typescript')).toEqual({ code: text, regions: {} })
  })

  it.each([
    ['// #region\nx\n// #endregion', 'Line 1: a #region needs a name'],
    ['// #region two words\nx\n// #endregion', 'Line 1: a #region needs a name'],
    [
      '// #region a\nx\n// #endregion\n// #region a\ny\n// #endregion',
      'Line 4: a second region named "a"',
    ],
    ['x\n// #endregion', 'Line 2: an #endregion without a #region'],
    ['// #region a\nx\n// #endregion b', 'Line 3: #endregion b closes the region "a"'],
    ['// #region a\n\n// #endregion', 'Line 1: the region "a" is empty'],
    ['// #region a\nx', 'Line 1: the region "a" has no #endregion'],
  ])('fails on a broken region: %j', (text, message) => {
    expect(() => cutRegions(text, 'typescript')).toThrow(message)
  })

  it('names the file when a region is broken', async () => {
    await expect(readSource(fixture('broken.ts'), rootDir)).rejects.toThrow(
      `${fixture('broken.ts')}: Line 2: the region "unclosed" has no #endregion`,
    )
  })
})
