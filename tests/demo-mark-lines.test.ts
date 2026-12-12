import { describe, expect, it } from 'vitest'
import { demoMarkLines } from '../app/utils/demoMarkLines'

/** Shiki's HTML of lines of code: a span per line, one line break between two lines. */
const highlighted = (...lines: string[]) =>
  `<pre class="shiki" style="color:#e0def4"><code>${lines
    .map((line) => `<span class="line">${line}</span>`)
    .join('\n')}</code></pre>`

const line = (text: string) => `<span class="line">${text}</span>`

describe('demoMarkLines', () => {
  it('puts the lines given, and the line break after them, in a mark', () => {
    expect(demoMarkLines(highlighted('a', 'b', 'c', 'd'), { start: 2, end: 3 })).toBe(
      `<pre class="shiki" style="color:#e0def4"><code>${line('a')}\n<mark>${line('b')}\n${line('c')}\n</mark>${line('d')}</code></pre>`,
    )
  })

  it('marks the first line, and the last without a line break after it', () => {
    expect(demoMarkLines(highlighted('a', 'b'), { start: 1, end: 1 })).toBe(
      `<pre class="shiki" style="color:#e0def4"><code><mark>${line('a')}\n</mark>${line('b')}</code></pre>`,
    )
    expect(demoMarkLines(highlighted('a', 'b'), { start: 2, end: 2 })).toBe(
      `<pre class="shiki" style="color:#e0def4"><code>${line('a')}\n<mark>${line('b')}</mark></code></pre>`,
    )
  })

  it('writes the attributes given in the mark’s tag', () => {
    expect(demoMarkLines(highlighted('a'), { start: 1, end: 1 }, 'class="m" tabindex="-1"')).toBe(
      `<pre class="shiki" style="color:#e0def4"><code><mark class="m" tabindex="-1">${line('a')}</mark></code></pre>`,
    )
  })

  it('marks only the lines the code has', () => {
    expect(demoMarkLines(highlighted('a', 'b'), { start: 2, end: 5 })).toBe(
      demoMarkLines(highlighted('a', 'b'), { start: 2, end: 2 }),
    )
    expect(demoMarkLines(highlighted('a', 'b'), { start: 3, end: 4 })).toBe(highlighted('a', 'b'))
  })

  it('gives back what is not Shiki’s code as it is', () => {
    expect(demoMarkLines('<p>a</p>', { start: 1, end: 1 })).toBe('<p>a</p>')
  })
})
