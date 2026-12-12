/**
 * Shiki's HTML of a file, with some of its lines in a `<mark>`: the lines from `start` to `end`,
 * and the line break after the last of them, so a mark drawn as a block holds exactly those lines,
 * with no empty line before or after it. Lines outside the code are left out of the mark; with
 * none in it the HTML is given back as it is.
 *
 * @param html The highlighted file, a `<pre>` whose `<code>` has a `<span class="line">` per line,
 *   one line break between two lines, as Shiki writes it.
 * @param lines The first and last line to mark, counted from 1.
 * @param attributes The mark's attributes, as they are written in its tag.
 */
export function demoMarkLines(html: string, { start, end }: DemoSourceLines, attributes = '') {
  const parts = /^(<pre\b[^>]*><code\b[^>]*>)([\s\S]*)(<\/code><\/pre>)$/.exec(html)
  if (!parts) return html
  const [, open = '', code = '', close = ''] = parts

  const lines = code.split('\n')
  const first = Math.max(start, 1)
  const last = Math.min(end, lines.length)
  if (first > last) return html

  const before = lines.slice(0, first - 1).map((line) => `${line}\n`)
  const marked = lines.slice(first - 1, last).join('\n') + (last < lines.length ? '\n' : '')
  const after = lines.slice(last).join('\n')
  const tag = attributes ? `<mark ${attributes}>` : '<mark>'

  return `${open}${before.join('')}${tag}${marked}</mark>${after}${close}`
}
