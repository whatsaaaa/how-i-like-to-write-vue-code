// `import source from '~/demos/user-search/UserSearch.vue?source'` gives that file as a demo shows
// it (DemoSource, shared/demo-source.d.ts): its text and its highlighted HTML, read and highlighted
// when the app is built. The file shown is the file that runs, so the two cannot drift, and a
// file that is renamed or removed fails the build. No highlighter reaches the browser.
import { readFile } from 'node:fs/promises'
import { basename, extname, relative, sep } from 'node:path'
import { addVitePlugin, defineNuxtModule } from '@nuxt/kit'
import { codeTheme } from '@whatsaaaa/design-system/shiki'
import type { VitePlugin } from 'nuxt/schema'
import { createHighlighter, type Highlighter } from 'shiki'

const QUERY = '?source'
const PREFIX = '\0demo-source:'
// The Vue plugin compiles every module whose id ends in .vue, whatever its query. So the id of a
// source ends in a suffix of its own, or a .vue file's source would be compiled as a component.
const SUFFIX = '.source'

/** Shiki's language for each extension a demo shows. Any other file is shown as plain text. */
const languages: Record<string, string> = {
  vue: 'vue',
  ts: 'typescript',
  js: 'javascript',
  json: 'json',
  css: 'css',
}

/** A region's text, before it is highlighted. */
interface RegionText {
  code: string
  language: string
}

/**
 * Takes the marker lines out of a file's text and cuts out its regions. A region starts at a line
 * that is only a `#region <name>` comment and ends at the next `#endregion` comment that closes
 * it, as editors fold them: `// #region name`, `<!-- #region name -->` or `/* #region name *\/`.
 * Regions may nest. A region's code is its lines without marker lines, without the indent they
 * share. The rest of the file is kept as it is.
 *
 * @param text The file's text.
 * @param language Shiki's language for the file.
 */
export function cutRegions(text: string, language: string) {
  const lines = text.split('\n')
  const kept: string[] = []
  const open: { name: string; start: number; lines: string[] }[] = []
  const regions: Record<string, RegionText> = {}

  for (const [index, line] of lines.entries()) {
    const marker = parseMarker(line)
    if (!marker) {
      kept.push(line)
      for (const region of open) region.lines.push(line)
      continue
    }

    const lineNumber = index + 1
    if (marker.kind === 'region') {
      if (!/^[\w-]+$/.test(marker.label)) {
        throw new Error(
          `Line ${lineNumber}: a #region needs a name of letters, digits, _ and -, not "${marker.label}"`,
        )
      }
      if (marker.label === '__proto__') {
        throw new Error(`Line ${lineNumber}: a region cannot be named "__proto__"`)
      }
      if (
        Object.hasOwn(regions, marker.label) ||
        open.some((region) => region.name === marker.label)
      ) {
        throw new Error(`Line ${lineNumber}: a second region named "${marker.label}"`)
      }
      open.push({ name: marker.label, start: index, lines: [] })
      continue
    }

    const region = open.pop()
    if (!region) throw new Error(`Line ${lineNumber}: an #endregion without a #region`)
    if (marker.label && marker.label !== region.name) {
      throw new Error(
        `Line ${lineNumber}: #endregion ${marker.label} closes the region "${region.name}"`,
      )
    }
    if (!region.lines.some((regionLine) => regionLine.trim())) {
      throw new Error(`Line ${region.start + 1}: the region "${region.name}" is empty`)
    }
    regions[region.name] = {
      code: dedent(region.lines),
      language: regionLanguage(lines, region.start, index, language),
    }
  }

  const unclosed = open.pop()
  if (unclosed)
    throw new Error(`Line ${unclosed.start + 1}: the region "${unclosed.name}" has no #endregion`)

  return { code: kept.join('\n'), regions }
}

/** The kind and label of a line that is only a `#region` or `#endregion` comment. */
function parseMarker(line: string) {
  const comment = /^(?:\/\/(.*)|\/\*(.*)\*\/|<!--(.*)-->)$/.exec(line.trim())
  if (!comment) return

  const marker = /^#(region|endregion)(?:\s+(.*))?$/.exec(
    (comment[1] ?? comment[2] ?? comment[3] ?? '').trim(),
  )
  if (!marker) return

  return { kind: marker[1] as 'region' | 'endregion', label: marker[2]?.trim() ?? '' }
}

/** The lines joined, without the indent their non-blank lines share. */
function dedent(lines: string[]) {
  const indents = lines
    .filter((line) => line.trim())
    .map((line) => /^\s*/.exec(line)?.[0].length ?? 0)
  const indent = Math.min(...indents)

  return lines.map((line) => (line.trim() ? line.slice(indent) : '')).join('\n')
}

/**
 * Shiki's language for a region. In a Vue file it is the language of the block the region is in:
 * the script's, CSS for a style, Vue's template language for the template.
 */
function regionLanguage(lines: string[], start: number, end: number, language: string) {
  if (language !== 'vue') return language

  const block = vueBlockAt(lines, start)
  return block === vueBlockAt(lines, end) ? block : language
}

/** Shiki's language for the top-level block of a Vue file that holds the given line. */
function vueBlockAt(lines: string[], index: number) {
  let block = 'vue'
  for (const line of lines.slice(0, index)) {
    const tag = /^<(\/?)(template|script|style)\b([^>]*)>/.exec(line)
    if (!tag) continue
    if (tag[1]) {
      block = 'vue'
    } else if (tag[2] === 'template') {
      block = 'vue-html'
    } else if (tag[2] === 'style') {
      block = 'css'
    } else {
      block = /\blang=["']ts["']/.test(tag[3] ?? '') ? 'typescript' : 'javascript'
    }
  }

  return block
}

let highlighter: Promise<Highlighter> | undefined

/** Highlights code with the design system's code theme, in Shiki's language for it. */
async function highlight(code: string, language: string) {
  highlighter ??= createHighlighter({
    themes: [codeTheme],
    langs: [...Object.values(languages), 'vue-html'],
  })

  // A final newline would be drawn as an empty last line.
  return (await highlighter).codeToHtml(code.replace(/\n$/, ''), {
    lang: language,
    theme: codeTheme.name,
  })
}

/**
 * Reads a file and makes what its `?source` import gives.
 *
 * @param file The file's absolute path.
 * @param rootDir The project's root, which the path it gives starts from.
 */
export async function readSource(file: string, rootDir: string): Promise<DemoSource> {
  const lang = extname(file).slice(1)
  const language = languages[lang] ?? 'text'

  let cut: ReturnType<typeof cutRegions>
  try {
    cut = cutRegions(await readFile(file, 'utf8'), language)
  } catch (error) {
    throw new Error(`${file}: ${(error as Error).message}`, { cause: error })
  }

  const regions: Record<string, DemoSourceRegion> = {}
  for (const [name, region] of Object.entries(cut.regions)) {
    regions[name] = { code: region.code, html: await highlight(region.code, region.language) }
  }

  return {
    name: basename(file),
    path: relative(rootDir, file).split(sep).join('/'),
    lang,
    code: cut.code,
    html: await highlight(cut.code, language),
    regions,
  }
}

/**
 * The Vite plugin that makes an import ending in `?source` give the file's DemoSource.
 *
 * @param rootDir The project's root, which each source's path starts from.
 */
export function demoSourcePlugin(rootDir: string) {
  return {
    name: 'demo-source',
    enforce: 'pre',
    async resolveId(id, importer) {
      if (!id.endsWith(QUERY)) return
      const resolved = await this.resolve(id.slice(0, -QUERY.length), importer, { skipSelf: true })
      if (resolved) return PREFIX + resolved.id + SUFFIX
    },
    async load(id) {
      if (!id.startsWith(PREFIX)) return
      const file = id.slice(PREFIX.length, -SUFFIX.length)
      this.addWatchFile(file)
      return `export default ${JSON.stringify(await readSource(file, rootDir))}`
    },
  } satisfies VitePlugin
}

export default defineNuxtModule({
  meta: { name: 'demo-source' },
  setup(_options, nuxt) {
    addVitePlugin(demoSourcePlugin(nuxt.options.rootDir))
  },
})
