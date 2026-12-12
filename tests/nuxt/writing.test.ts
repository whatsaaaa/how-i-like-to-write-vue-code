import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, it } from 'vitest'
import { h } from 'vue'
import DemoCallout from '~/components/demo/Callout.vue'
import DemoSnippet from '~/components/demo/Snippet.vue'
import clickCounterVue from '../fixtures/demo-source/ClickCounter.vue?source'
import regionsTs from '../fixtures/demo-source/regions.ts?source'

describe('DemoCallout', () => {
  const body = { default: () => h('p', 'Type a name.') }

  it('is a note by default, the system callout without a kind', async () => {
    const wrapper = await mountSuspended(DemoCallout, { slots: body })
    const callout = wrapper.get('aside')
    expect(callout.classes()).toContain('ws-callout')
    expect(callout.classes().filter((name) => name.startsWith('ws-callout--'))).toEqual([])
    expect(callout.get('p').text()).toBe('Type a name.')
  })

  it.each(['tip', 'warning', 'danger'] as const)('is a %s as the kind says', async (kind) => {
    const wrapper = await mountSuspended(DemoCallout, { props: { kind }, slots: body })
    expect(wrapper.get('aside').classes()).toEqual(
      expect.arrayContaining(['ws-callout', `ws-callout--${kind}`]),
    )
  })

  it('has its title over the text', async () => {
    const wrapper = await mountSuspended(DemoCallout, {
      props: { kind: 'tip', title: 'Try it' },
      slots: body,
    })
    const [title, text] = wrapper.findAll('aside > p')
    expect(title?.classes()).toContain('ws-callout__title')
    expect(title?.text()).toBe('Try it')
    expect(text?.text()).toBe('Type a name.')
  })

  it('has no title without one', async () => {
    const wrapper = await mountSuspended(DemoCallout, { slots: body })
    expect(wrapper.find('.ws-callout__title').exists()).toBe(false)
  })
})

describe('DemoSnippet', () => {
  /** The figure's caption, and the code as a reader sees it. */
  const shown = async (props: { source: DemoSource; region?: string }) => {
    const wrapper = await mountSuspended(DemoSnippet, { props })
    const figure = wrapper.get('figure')
    return {
      figure,
      caption: figure.findAll('figcaption > span').map((part) => part.text()),
      code: figure.get('pre').element.textContent,
    }
  }

  it('shows the whole file, without its marker lines, in the system code block', async () => {
    const { figure, code } = await shown({ source: regionsTs })
    expect(figure.classes()).toContain('ws-code')
    expect(code).toBe(regionsTs.code.replace(/\n$/, ''))
    expect(code).not.toContain('#region')
  })

  it('has the file name and its language as its caption', async () => {
    expect((await shown({ source: regionsTs })).caption).toEqual(['regions.ts', 'ts'])
    expect((await shown({ source: regionsTs, region: 'increment' })).caption).toEqual([
      'regions.ts',
      'ts',
    ])
  })

  it("names the language of a .vue file's region, and the file's for the whole file", async () => {
    const caption = async (region?: string) =>
      (await shown({ source: clickCounterVue, region })).caption
    expect(await caption()).toEqual(['ClickCounter.vue', 'vue'])
    expect(await caption('increment')).toEqual(['ClickCounter.vue', 'ts'])
    expect(await caption('style')).toEqual(['ClickCounter.vue', 'css'])
    expect(await caption('button')).toEqual(['ClickCounter.vue', 'html'])
    expect(await caption('counter')).toEqual(['ClickCounter.vue', 'vue'])
  })

  it('shows a region alone, without its indent and its marker lines', async () => {
    const { code } = await shown({ source: regionsTs, region: 'increment' })
    expect(code).toBe(
      [
        'function increment() {',
        '  counter.count += 1',
        '',
        '  console.info(counter.count)',
        '}',
      ].join('\n'),
    )
  })

  it('shows the code as it was highlighted, in a block the keyboard can scroll', async () => {
    const { figure } = await shown({ source: regionsTs, region: 'types' })
    const pre = figure.get('pre')
    expect(pre.attributes('tabindex')).toBe('0')
    // the theme's colors are on the code's tokens; the block is the system's, without Shiki's own
    expect(pre.attributes('style')).toBeUndefined()
    expect(pre.element.innerHTML).toMatch(/^<code><span class="line">/)
    expect(regionsTs.regions.types?.html).toContain(pre.element.innerHTML)
  })

  it('throws while it renders when the file has no region of that name', async () => {
    await expect(shown({ source: regionsTs, region: 'decrement' })).rejects.toThrow(
      'tests/fixtures/demo-source/regions.ts has no region named "decrement". Its regions: types, log, increment.',
    )
  })

  it('takes no region from the prototype of the regions', async () => {
    await expect(shown({ source: regionsTs, region: 'toString' })).rejects.toThrow(
      'has no region named "toString"',
    )
  })
})
