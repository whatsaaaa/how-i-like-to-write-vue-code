import { cp, mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises'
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
 * The language cutRegions gives each region of a .vue fixture. In GenericList.vue the formatter
 * wrapped the tag of the `<script setup lang="ts">` that holds the props region over five lines,
 * the scripts region starts in one script and ends in the other, and the styles region starts in
 * one style and ends in the other.
 */
async function vueRegionLanguages(name: string) {
  const { regions } = cutRegions(await readFile(fixture(name), 'utf8'), 'vue')

  return Object.fromEntries(Object.entries(regions).map(([key, region]) => [key, region.language]))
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

  it("gives a .vue file's region the language of its block", async () => {
    expect(await vueRegionLanguages('ClickCounter.vue')).toEqual(clickCounterLanguages)
  })

  it('finds the blocks of a .vue file as Vue does', async () => {
    expect(await vueRegionLanguages('GenericList.vue')).toEqual({
      item: 'typescript',
      props: 'typescript',
      scripts: 'vue',
      styles: 'vue',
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

    expect(cutRegions(text, 'typescript').regions).toEqual({
      constructor: { code: '1', language: 'typescript' },
      toString: { code: '2', language: 'typescript' },
      hasOwnProperty: { code: '3', language: 'typescript' },
    })
  })

  it('keeps a comment that only mentions a region', () => {
    const text = 'const a = 1 // #region a\n// a #region is folded'

    expect(cutRegions(text, 'typescript')).toEqual({ code: text, regions: {} })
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
    expect(() => cutRegions(text, 'typescript')).toThrow(message)
  })

  it('names the file when a region is broken', async () => {
    await expect(readSource(fixture('broken.ts'), rootDir)).rejects.toThrow(
      `${fixture('broken.ts')}: Line 2: the region "unclosed" has no #endregion`,
    )
  })
})
