import { cp, mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { codeTheme } from '@whatsaaaa/design-system/shiki'
import { codeToHtml } from 'shiki'
import vue from '@vitejs/plugin-vue'
import { createServer, type HotPayload, type UpdatePayload, type ViteDevServer } from 'vite'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { cutRegions, demoSourcePlugin, readSource } from '../modules/demo-source'

const rootDir = fileURLToPath(new URL('..', import.meta.url))
const fixtures = join(rootDir, 'tests/fixtures/demo-source')
const fixture = (name: string) => join(fixtures, name)

/**
 * Shiki's language for each region of ClickCounter.vue, by the block it is in: `<script setup
 * lang="ts">`, `<template>` or `<style>`. The counter region starts in the script and ends in the
 * template, so it is in no one block and has the file's language.
 */
const clickCounterLanguages: Record<string, string> = {
  counter: 'vue',
  increment: 'typescript',
  button: 'vue-html',
  style: 'css',
}

/**
 * The language of each region of ClickCounter.vue as the caption names it: the block's `lang`, or
 * Vue's default for the block, and `vue` for the counter region, which is in no one block.
 */
const clickCounterLangs: Record<string, string> = {
  counter: 'vue',
  increment: 'ts',
  button: 'html',
  style: 'css',
}

/**
 * The language cutRegions gives each region of a .vue fixture: Shiki's, or the one the caption
 * names. In GenericList.vue the formatter wrapped the tag of the `<script setup lang="ts">` that
 * holds the props region over five lines, the scripts region starts in one script and ends in the
 * other, and the styles region starts in one style and ends in the other, a `<style lang="scss">`
 * that holds the item-style region.
 */
async function vueRegionLanguages(name: string, key: 'language' | 'lang' = 'language') {
  const { regions } = cutRegions(await readFile(fixture(name), 'utf8'), 'vue')

  return Object.fromEntries(Object.entries(regions).map(([region, cut]) => [region, cut[key]]))
}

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
      path: 'tests/fixtures/demo-source/plain.ts',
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

    expect(Object.keys(source.regions).toSorted()).toEqual(
      Object.keys(clickCounterLanguages).toSorted(),
    )
    expect(source.regions.button?.code).toMatch(/^<button type="button"/)
    expect(source.regions.style?.code).toMatch(/^\.counter \{/)
    for (const [name, lang] of Object.entries(clickCounterLanguages)) {
      const region = source.regions[name]
      if (!region) throw new Error(`no region named "${name}"`)
      expect(region.html).toBe(await codeToHtml(region.code.trimEnd(), { lang, theme: codeTheme }))
    }
  })

  it("names each region's language", async () => {
    const { source: regions } = await importSource('regions.ts')
    const { source: clickCounter } = await importSource('ClickCounter.vue')
    const { source: genericList } = await importSource('GenericList.vue')
    const langs = (source: DemoSource) =>
      Object.fromEntries(
        Object.entries(source.regions).map(([name, region]) => [name, region.lang]),
      )

    expect(langs(regions)).toEqual({ types: 'ts', log: 'ts', increment: 'ts' })
    expect(langs(clickCounter)).toEqual(clickCounterLangs)
    expect(langs(genericList)).toEqual({
      item: 'ts',
      props: 'ts',
      scripts: 'vue',
      'item-style': 'scss',
      styles: 'vue',
    })
  })
})

describe('the ?source import in a Vite dev server', () => {
  let root: string
  let server: ViteDevServer
  const payloads: HotPayload[] = []

  beforeAll(async () => {
    // A copy of the fixtures to change, inside the project so that Vue resolves from it.
    await mkdir(join(rootDir, '.cache'), { recursive: true })
    root = await realpath(await mkdtemp(join(rootDir, '.cache/demo-source-')))
    await cp(fixtures, root, { recursive: true })

    server = await createServer({
      root,
      configFile: false,
      logLevel: 'silent',
      cacheDir: join(root, '.vite'),
      optimizeDeps: { noDiscovery: true },
      server: { middlewareMode: true, ws: false },
      plugins: [vue(), demoSourcePlugin(root)],
    })
    const { hot } = server.environments.client
    const send = hot.send.bind(hot)
    hot.send = (payload: HotPayload) => {
      payloads.push(payload)
      send(payload)
    }
  })

  afterAll(async () => {
    await server?.close()
    if (root) await rm(root, { recursive: true, force: true })
  })

  it('updates what shows the source of a component that is changed', async () => {
    // ShowsSource.vue runs ClickCounter.vue and shows its source, as a demo page does.
    await server.transformRequest('/ShowsSource.vue')
    await server.transformRequest('/ClickCounter.vue')
    await server.transformRequest('/ClickCounter.vue?source')

    const file = join(root, 'ClickCounter.vue')
    await writeFile(file, (await readFile(file, 'utf8')).replace('+= 1', '+= 2'))
    const update = await vi.waitFor(
      () => {
        const payload = payloads.find((sent): sent is UpdatePayload => sent.type === 'update')
        if (!payload) throw new Error('Vite sent no update')
        return payload
      },
      { timeout: 5000 },
    )

    // The Vue plugin updates the component alone: the source reaches the page only when its own
    // update is added after the Vue plugin has made its list.
    expect(update.updates.map(({ path }) => path).toSorted()).toEqual([
      '/ClickCounter.vue',
      '/ShowsSource.vue',
    ])
    const source = await server.transformRequest('/ClickCounter.vue?source')
    expect(source?.code).toContain('+= 2')
  })
})

/** The text of each line of a file as the Code view shows it: Shiki's lines of its HTML. */
function shownLines(html: string) {
  const code = /<code>([\s\S]*)<\/code>/.exec(html)?.[1]
  if (code === undefined) throw new Error('the HTML has no code')
  const entities: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }

  return code
    .split('\n')
    .map((line) =>
      line
        .replaceAll(/<[^>]*>/g, '')
        .replaceAll(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (_entity, hex, decimal, name) =>
          hex || decimal
            ? String.fromCodePoint(Number.parseInt(hex ?? decimal, hex ? 16 : 10))
            : (entities[name] ?? `&${name};`),
        ),
    )
}

/** The lines of a region as the Code view shows them, without the indent they share. */
function regionAsShown(source: DemoSource, name: string) {
  const region = source.regions[name]
  if (!region) throw new Error(`no region named "${name}"`)
  const lines = shownLines(source.html).slice(region.lines.start - 1, region.lines.end)
  const indent = Math.min(
    ...lines.filter((line) => line.trim()).map((line) => /^\s*/.exec(line)![0].length),
  )

  return lines.map((line) => (line.trim() ? line.slice(indent) : '')).join('\n')
}

describe("a region's lines", () => {
  it('are where the region is in the file as it is shown, without the marker lines before it', async () => {
    const { source } = await importSource('regions.ts')

    expect(
      Object.fromEntries(Object.entries(source.regions).map(([name, { lines }]) => [name, lines])),
    ).toEqual({
      types: { start: 1, end: 3 },
      increment: { start: 7, end: 11 },
      log: { start: 10, end: 10 },
    })
  })

  it.each(['regions.ts', 'ClickCounter.vue', 'GenericList.vue'])(
    'hold the code of each region of %s, as the Code view shows it',
    async (name) => {
      const { source } = await importSource(name)
      const shown = shownLines(source.html)

      // the HTML has a line for each line of the code, and the regions' lines are among them
      expect(shown).toHaveLength(source.code.replace(/\n$/, '').split('\n').length)
      expect(Object.keys(source.regions).length).toBeGreaterThan(1)
      for (const [region, { code, lines }] of Object.entries(source.regions)) {
        expect(lines.start, region).toBeGreaterThanOrEqual(1)
        expect(lines.end, region).toBeLessThanOrEqual(shown.length)
        expect(regionAsShown(source, region), region).toBe(code)
      }
    },
  )

  it('end at the last line shown, when blank lines end the region and the file', async () => {
    const folder = await mkdtemp(join(tmpdir(), 'demo-source-'))
    try {
      const file = join(folder, 'last.ts')
      // no newline after the last marker, so the region's blank line is the file's last
      await writeFile(file, 'export const a = 1\n// #region b\nexport const b = 2\n\n// #endregion')
      const source = await readSource(file, folder)

      expect(shownLines(source.html)).toEqual(['export const a = 1', 'export const b = 2'])
      expect(source.regions.b?.lines).toEqual({ start: 2, end: 2 })
    } finally {
      await rm(folder, { recursive: true })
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
        a: { code: '1', lang: 'vue', language: 'vue', lines: { start: 1, end: 1 } },
        b: { code: '2', lang: 'vue', language: 'vue', lines: { start: 2, end: 2 } },
        c: { code: '3', lang: 'vue', language: 'vue', lines: { start: 3, end: 3 } },
      },
    })
  })

  it("gives a .vue file's region the language of its block", async () => {
    expect(await vueRegionLanguages('ClickCounter.vue')).toEqual(clickCounterLanguages)
    expect(await vueRegionLanguages('ClickCounter.vue', 'lang')).toEqual(clickCounterLangs)
  })

  it('finds the blocks of a .vue file as Vue does', async () => {
    expect(await vueRegionLanguages('GenericList.vue')).toEqual({
      item: 'typescript',
      props: 'typescript',
      scripts: 'vue',
      'item-style': 'text',
      styles: 'vue',
    })
    expect(await vueRegionLanguages('GenericList.vue', 'lang')).toEqual({
      item: 'ts',
      props: 'ts',
      scripts: 'vue',
      'item-style': 'scss',
      styles: 'vue',
    })
  })

  it("gives a .vue file's script and style without a lang Vue's default", () => {
    const text = [
      '<script>',
      '// #region script',
      'export default {}',
      '// #endregion',
      '</script>',
      '<style>',
      '/* #region style */',
      'p {}',
      '/* #endregion */',
      '</style>',
    ].join('\n')

    expect(cutRegions(text, 'vue').regions).toEqual({
      script: {
        code: 'export default {}',
        lang: 'js',
        language: 'javascript',
        lines: { start: 2, end: 2 },
      },
      style: { code: 'p {}', lang: 'css', language: 'css', lines: { start: 5, end: 5 } },
    })
  })

  it('takes a name an object already has', () => {
    const text = [
      '// #region constructor',
      '1',
      '// #endregion',
      '// #region toString',
      '2',
      '// #endregion',
      '// #region hasOwnProperty',
      '3',
      '// #endregion',
    ].join('\n')

    expect(cutRegions(text, 'ts').regions).toEqual({
      constructor: { code: '1', lang: 'ts', language: 'typescript', lines: { start: 1, end: 1 } },
      toString: { code: '2', lang: 'ts', language: 'typescript', lines: { start: 2, end: 2 } },
      hasOwnProperty: {
        code: '3',
        lang: 'ts',
        language: 'typescript',
        lines: { start: 3, end: 3 },
      },
    })
  })

  it('keeps a comment that only mentions a region', () => {
    const text = 'const a = 1 // #region a\n// a #region is folded'

    expect(cutRegions(text, 'ts')).toEqual({ code: text, regions: {} })
  })

  it.each([
    ['// #region\nx\n// #endregion', 'Line 1: a #region needs a name'],
    ['// #region two words\nx\n// #endregion', 'Line 1: a #region needs a name'],
    ['// #region __proto__\nx\n// #endregion', 'Line 1: a region cannot be named "__proto__"'],
    [
      '// #region a\nx\n// #endregion\n// #region a\ny\n// #endregion',
      'Line 4: a second region named "a"',
    ],
    ['x\n// #endregion', 'Line 2: an #endregion without a #region'],
    ['// #region a\nx\n// #endregion b', 'Line 3: #endregion b closes the region "a"'],
    ['// #region a\n\n// #endregion', 'Line 1: the region "a" is empty'],
    ['// #region a\nx', 'Line 1: the region "a" has no #endregion'],
  ])('fails on a broken region: %j', (text, message) => {
    expect(() => cutRegions(text, 'ts')).toThrow(message)
  })

  it('names the file when a region is broken', async () => {
    await expect(readSource(fixture('broken.ts'), rootDir)).rejects.toThrow(
      `${fixture('broken.ts')}: Line 2: the region "unclosed" has no #endregion`,
    )
  })
})
