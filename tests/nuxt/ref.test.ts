import { mountSuspended } from '@nuxt/test-utils/runtime'
import { flushPromises, type DOMWrapper, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h, type VNodeChild } from 'vue'
import DemoRef from '~/components/demo/Ref.vue'
import DemoShowcase from '~/components/demo/Showcase.vue'
import DemoSnippet from '~/components/demo/Snippet.vue'
import counterTs from '../fixtures/demo-pages/counter.ts?source'
import plainTs from '../fixtures/demo-source/plain.ts?source'
import regionsTs from '../fixtures/demo-source/regions.ts?source'

const ROUTE = '/demos/search-as-you-type'

const mounted: VueWrapper[] = []

afterEach(() => {
  // an element left in the page would still write the address while the next test runs
  for (const wrapper of mounted.splice(0)) wrapper.unmount()
})

/**
 * Mounts a showcase of regions.ts and plain.ts with the explanation given, in the page, where the
 * focus can be, and gives what Vue warned of while it did.
 */
async function mount(
  text: () => VNodeChild,
  sources: readonly [DemoSource, ...DemoSource[]] = [regionsTs, plainTs],
) {
  await useRouter().replace(ROUTE)
  await flushPromises()
  history.replaceState(history.state, '', ROUTE)
  const warnings: string[] = []
  const page = defineComponent(
    () => () =>
      h(
        DemoShowcase,
        { title: 'Pointing at code', kind: 'composable', sources },
        { example: () => h('p', { class: 'example' }, 'running'), default: text },
      ),
  )
  const wrapper = await mountSuspended(page, {
    route: ROUTE,
    attachTo: document.body,
    global: { config: { warnHandler: (message) => warnings.push(message) } },
  })
  mounted.push(wrapper)
  return { wrapper, warnings }
}

/** A ref to the region named of a file, or to the whole file, with the words given. */
const ref = (words: string, source: DemoSource, region?: string) =>
  h(DemoRef, { source, region }, () => words)

/** Presses a button and waits until the code has been shown. */
async function press(button: Pick<DOMWrapper<Element>, 'trigger'>) {
  await button.trigger('click')
  await flushPromises()
}

/** What the left half shows: the view, the file, and the text of the marked lines, if any. */
function shown(wrapper: VueWrapper) {
  return {
    view: wrapper.get('[role="group"][aria-label="View"] [aria-pressed="true"]').text(),
    file: wrapper.get('[role="tab"][aria-selected="true"]').text(),
    marked: wrapper.find('.demo-code__mark').exists()
      ? wrapper.get('.demo-code__mark').element.textContent
      : undefined,
  }
}

/** The lines of a file's code, from the first to the last given, as the marked lines read. */
function linesOf(source: DemoSource, { start, end }: DemoSourceLines) {
  const lines = source.code.replace(/\n$/, '').split('\n')
  return lines.slice(start - 1, end).join('\n') + (end < lines.length ? '\n' : '')
}

describe('DemoRef', () => {
  it('is a button in the text, with its words, which says what it does', async () => {
    const { wrapper } = await mount(() =>
      h('p', ['See ', ref('the increment', regionsTs, 'increment')]),
    )
    const button = wrapper.get('.demo-showcase__body p > button')
    expect(button.attributes('type')).toBe('button')
    expect(button.text()).toBe('the increment')
    const hint = document.getElementById(button.attributes('aria-describedby')!)
    expect(hint?.textContent).toBe("Shows it in the example's code")
  })

  it('shows the file in the Code view, with the region’s lines marked and focused', async () => {
    const { wrapper } = await mount(() => [
      ref('the increment', regionsTs, 'increment'),
      ref('the log', regionsTs, 'log'),
    ])
    expect(shown(wrapper)).toEqual({ view: 'Preview', file: 'regions.ts', marked: undefined })

    await press(wrapper.findAll('.demo-ref')[0]!)
    const lines = regionsTs.regions.increment!.lines
    expect(shown(wrapper)).toEqual({
      view: 'Code',
      file: 'regions.ts',
      marked: linesOf(regionsTs, lines),
    })
    // the mark holds the lines of the region, and only those
    expect(wrapper.get('.demo-code__mark').findAll('.line')).toHaveLength(
      lines.end - lines.start + 1,
    )
    expect(document.activeElement).toBe(wrapper.get('.demo-code__mark').element)
    expect(location.search).toBe('?view=code&file=regions.ts')
  })

  it('opens a whole file at its start, with nothing marked', async () => {
    const { wrapper } = await mount(() => ref('the greeting', plainTs))
    await press(wrapper.get('.demo-ref'))
    // a whole file: it opens at its start, nothing is marked, and the code takes the focus
    expect(shown(wrapper)).toEqual({ view: 'Code', file: 'plain.ts', marked: undefined })
    expect(document.activeElement).toBe(wrapper.get('[role="tabpanel"]').element)
    expect(location.search).toBe('?view=code&file=plain.ts')
  })

  it('marks one region at a time: another ref takes the mark', async () => {
    const { wrapper } = await mount(() => [
      ref('the increment', regionsTs, 'increment'),
      ref('the types', regionsTs, 'types'),
      ref('the greeting', plainTs),
    ])
    const [increment, types, greeting] = wrapper.findAll('.demo-ref')
    await press(increment!)
    await press(types!)
    expect(shown(wrapper).marked).toBe(linesOf(regionsTs, regionsTs.regions.types!.lines))
    expect(wrapper.findAll('.demo-code__mark')).toHaveLength(1)

    await press(greeting!)
    expect(shown(wrapper)).toEqual({ view: 'Code', file: 'plain.ts', marked: undefined })
  })

  it('takes the mark away once the reader shows another file or the example', async () => {
    const { wrapper } = await mount(() => ref('the increment', regionsTs, 'increment'))
    const [preview, code] = wrapper.findAll('[role="group"][aria-label="View"] button')

    await press(wrapper.get('.demo-ref'))
    await wrapper.findAll('[role="tab"]')[1]!.trigger('click')
    await wrapper.findAll('[role="tab"]')[0]!.trigger('click')
    expect(shown(wrapper)).toEqual({ view: 'Code', file: 'regions.ts', marked: undefined })

    await press(wrapper.get('.demo-ref'))
    await preview!.trigger('click')
    await code!.trigger('click')
    expect(shown(wrapper)).toEqual({ view: 'Code', file: 'regions.ts', marked: undefined })
  })

  it('marks the region again when it is pressed again', async () => {
    const { wrapper } = await mount(() => ref('the log', regionsTs, 'log'))
    await press(wrapper.get('.demo-ref'))
    ;(document.activeElement as HTMLElement).blur()
    await press(wrapper.get('.demo-ref'))
    expect(shown(wrapper).marked).toBe(linesOf(regionsTs, regionsTs.regions.log!.lines))
    expect(document.activeElement).toBe(wrapper.get('.demo-code__mark').element)
  })
})

describe('a DemoRef the page got wrong', () => {
  it.each([
    {
      mistake: 'a region the file does not have',
      text: () => ref('the decrement', regionsTs, 'decrement'),
      warning:
        'DemoRef points at the region "decrement" of tests/fixtures/demo-source/regions.ts, which has none of that name. Its regions: types, log, increment.',
    },
    {
      mistake: 'a region of a file without regions',
      text: () => ref('the greeting', plainTs, 'greet'),
      warning:
        'DemoRef points at the region "greet" of tests/fixtures/demo-source/plain.ts, which has none of that name. It has no regions.',
    },
    {
      mistake: 'a file that is not one of the showcase’s',
      text: () => ref('the counter', counterTs, 'increment'),
      warning:
        "DemoRef points at tests/fixtures/demo-pages/counter.ts, which is not one of the showcase's files: tests/fixtures/demo-source/regions.ts, tests/fixtures/demo-source/plain.ts.",
    },
  ])('warns of $mistake as the page renders, and does nothing', async ({ text, warning }) => {
    const { wrapper, warnings } = await mount(text)
    expect(warnings).toEqual([warning])

    await press(wrapper.get('.demo-ref'))
    expect(shown(wrapper)).toEqual({ view: 'Preview', file: 'regions.ts', marked: undefined })
  })

  it('warns when it is outside a showcase', async () => {
    const warnings: string[] = []
    const wrapper = await mountSuspended(DemoRef, {
      props: { source: regionsTs, region: 'log' },
      slots: { default: () => 'the log' },
      global: { config: { warnHandler: (message) => warnings.push(message) } },
    })
    mounted.push(wrapper)
    expect(warnings).toEqual(['DemoRef needs a DemoShowcase around it, whose code it shows.'])
    await press(wrapper.get('button'))
  })
})

describe("a snippet's caption", () => {
  it('shows the file with the snippet’s region marked, as a DemoRef does', async () => {
    const { wrapper } = await mount(() => h(DemoSnippet, { source: regionsTs, region: 'log' }))
    const name = wrapper.get('figcaption > button')
    expect(name.text()).toBe('regions.ts')
    expect(name.attributes('aria-describedby')).toBeDefined()

    await press(name)
    expect(shown(wrapper)).toEqual({
      view: 'Code',
      file: 'regions.ts',
      marked: linesOf(regionsTs, regionsTs.regions.log!.lines),
    })
    expect(document.activeElement).toBe(wrapper.get('.demo-code__mark').element)
  })

  it('opens a whole file at its start', async () => {
    const { wrapper } = await mount(() => h(DemoSnippet, { source: plainTs }))
    await press(wrapper.get('figcaption > button'))
    expect(shown(wrapper)).toEqual({ view: 'Code', file: 'plain.ts', marked: undefined })
  })

  it('is plain for a file the showcase does not run, and outside a showcase', async () => {
    const { wrapper, warnings } = await mount(() => h(DemoSnippet, { source: counterTs }))
    expect(wrapper.find('figcaption > button').exists()).toBe(false)
    expect(wrapper.get('figcaption > .demo-snippet__name').text()).toBe('counter.ts')
    expect(warnings).toEqual([])

    const alone = await mountSuspended(DemoSnippet, { props: { source: regionsTs } })
    mounted.push(alone)
    expect(alone.find('figcaption > button').exists()).toBe(false)
  })
})
