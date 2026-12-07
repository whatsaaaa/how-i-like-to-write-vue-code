import { mountSuspended } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import DemoShowcase from '~/components/demo/Showcase.vue'

/** A file as a `?source` import gives it. */
const source = (path: string, code = `// ${path}\n`): DemoSource => {
  const name = path.split('/').at(-1)!
  return {
    name,
    path,
    lang: name.split('.').at(-1)!,
    code,
    html: `<pre class="shiki" tabindex="0"><code>${code}</code></pre>`,
    regions: {},
  }
}

const sources: [DemoSource, ...DemoSource[]] = [
  source('app/demos/user-search/useUserSearch.ts'),
  source('app/demos/user-search/UserSearch.vue'),
  source('app/demos/user-search/user.ts'),
]

const slots = {
  example: () => h('p', { class: 'example' }, 'running'),
  lead: () => 'What the demo is.',
  default: () => h('h2', 'A section'),
}

const props = { title: 'Search as you type', kind: 'composable', sources } as const

const mounted: { unmount: () => void }[] = []

/**
 * Mounts the element on a page at the address given, as a browser opens it: the route the element
 * reads and the window's location are at the address before the element is set up.
 */
async function mount(
  route = '/demos/search-as-you-type',
  overrides: Record<string, unknown> = {},
  given: Partial<typeof slots> = slots,
) {
  await useRouter().replace(route)
  await flushPromises()
  history.replaceState(history.state, '', route)
  const wrapper = await mountSuspended(DemoShowcase, {
    props: { ...props, ...overrides },
    slots: given,
    route,
  })
  mounted.push(wrapper)
  return wrapper
}

/** The query and the hash of the address the browser shows. */
const address = () => location.search + location.hash

afterEach(() => {
  // an element left in the page would still write the address while the next test runs
  for (const wrapper of mounted.splice(0)) wrapper.unmount()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('DemoShowcase', () => {
  it('is an article named by its title, the h1', async () => {
    const wrapper = await mount()
    const article = wrapper.get('article')
    const title = wrapper.get('h1')
    expect(title.text()).toBe('Search as you type')
    expect(article.attributes('aria-labelledby')).toBe(title.attributes('id'))
  })

  it('puts the example and its code in one section, and the text in a region', async () => {
    const wrapper = await mount()
    const stage = wrapper.get('section')
    expect(stage.attributes('aria-label')).toBe('Example and its code')
    expect(stage.find('.example').exists()).toBe(true)

    const text = wrapper.get('[role="region"][aria-label="Explanation"]')
    expect(text.get('h1 + p').text()).toBe('What the demo is.')
    expect(text.get('.ws-prose h2').text()).toBe('A section')
  })

  it('shows the kind as a tag', async () => {
    const wrapper = await mount(undefined, { kind: 'store' })
    expect(wrapper.get('.demo-showcase__kind').text()).toBe('store')
  })

  it('takes its path from the route, or from the prop', async () => {
    const parts = (wrapper: Awaited<ReturnType<typeof mount>>) =>
      wrapper.findAll('.ws-crumb > span').map((part) => part.text())
    expect(parts(await mount())).toEqual(['demos', 'search-as-you-type'])
    expect(parts(await mount(undefined, { path: ['demos', 'composables'] }))).toEqual([
      'demos',
      'composables',
    ])
  })

  it('leaves out the lead and the body it is not given', async () => {
    const wrapper = await mount(undefined, {}, { example: slots.example })
    expect(wrapper.find('h1 + p').exists()).toBe(false)
    expect(wrapper.find('.demo-showcase__body').exists()).toBe(false)
  })

  it('places the example as its layout says', async () => {
    const wrapper = await mount(undefined, { layout: 'center' })
    expect(wrapper.get('.demo-stage').attributes('data-layout')).toBe('center')
  })
})

describe('the view switch', () => {
  it('is a group named View, with Preview pressed', async () => {
    const wrapper = await mount()
    const group = wrapper.get('[role="group"]')
    expect(group.attributes('aria-label')).toBe('View')
    const buttons = group.findAll('button')
    expect(buttons.map((button) => button.text())).toEqual(['Preview', 'Code'])
    expect(buttons.map((button) => button.attributes('aria-pressed'))).toEqual(['true', 'false'])
    expect(wrapper.get('.demo-stage').attributes('hidden')).toBeUndefined()
    expect(wrapper.get('.demo-code').attributes('hidden')).toBeDefined()
  })

  it('shows the code and keeps the example in the page, hidden', async () => {
    const wrapper = await mount()
    const [preview, code] = wrapper.get('[role="group"]').findAll('button')
    await code!.trigger('click')
    expect(code!.attributes('aria-pressed')).toBe('true')
    expect(preview!.attributes('aria-pressed')).toBe('false')
    expect(wrapper.get('.demo-code').attributes('hidden')).toBeUndefined()
    // the example is still there, so it keeps its state
    expect(wrapper.get('.demo-stage').attributes('hidden')).toBeDefined()
    expect(wrapper.get('.demo-stage .example').text()).toBe('running')

    await preview!.trigger('click')
    expect(wrapper.get('.demo-stage').attributes('hidden')).toBeUndefined()
    expect(wrapper.get('.demo-code').attributes('hidden')).toBeDefined()
  })
})

describe('the code', () => {
  it('has a tab per file in a tablist named Files, and the first file shows', async () => {
    const wrapper = await mount()
    const list = wrapper.get('[role="tablist"]')
    expect(list.attributes('aria-label')).toBe('Files')
    const tabs = list.findAll('[role="tab"]')
    expect(tabs.map((tab) => tab.text())).toEqual(['useUserSearch.ts', 'UserSearch.vue', 'user.ts'])
    expect(tabs.map((tab) => tab.attributes('aria-selected'))).toEqual(['true', 'false', 'false'])
    // only the current tab is in the tab order
    expect(tabs.map((tab) => tab.attributes('tabindex'))).toEqual(['0', '-1', '-1'])

    const panel = wrapper.get('[role="tabpanel"]')
    for (const tab of tabs) expect(tab.attributes('aria-controls')).toBe(panel.attributes('id'))
    expect(panel.attributes('aria-labelledby')).toBe(tabs[0]!.attributes('id'))
    expect(panel.attributes('tabindex')).toBe('0')
    expect(panel.get('.demo-code__path').text()).toBe('app/demos/user-search/useUserSearch.ts')
    expect(panel.get('code').text()).toBe('// app/demos/user-search/useUserSearch.ts')
    // the panel takes the focus, not the code in it
    expect(panel.get('pre').attributes('tabindex')).toBeUndefined()
  })

  it('shows the file of the tab chosen', async () => {
    const wrapper = await mount()
    const tabs = wrapper.findAll('[role="tab"]')
    await tabs[2]!.trigger('click')
    expect(tabs.map((tab) => tab.attributes('aria-selected'))).toEqual(['false', 'false', 'true'])
    const panel = wrapper.get('[role="tabpanel"]')
    expect(panel.attributes('aria-labelledby')).toBe(tabs[2]!.attributes('id'))
    expect(panel.get('.demo-code__path').text()).toBe('app/demos/user-search/user.ts')
  })

  it('moves between the tabs with the arrow keys, Home and End, and wraps', async () => {
    const wrapper = await mount()
    const list = wrapper.get('[role="tablist"]')
    const selected = () =>
      wrapper.findAll('[role="tab"]').findIndex((tab) => tab.attributes('aria-selected') === 'true')

    await list.trigger('keydown', { key: 'ArrowLeft' })
    expect(selected()).toBe(2)
    await list.trigger('keydown', { key: 'ArrowRight' })
    expect(selected()).toBe(0)
    await list.trigger('keydown', { key: 'End' })
    expect(selected()).toBe(2)
    await list.trigger('keydown', { key: 'Home' })
    expect(selected()).toBe(0)
    await list.trigger('keydown', { key: 'ArrowRight' })
    expect(selected()).toBe(1)
  })

  it('has no tabs for one file: its path is the caption of the code', async () => {
    const wrapper = await mount(undefined, { sources: [sources[0]] })
    expect(wrapper.find('[role="tablist"]').exists()).toBe(false)
    const caption = wrapper.get('.demo-code__caption')
    expect(caption.text()).toBe('app/demos/user-search/useUserSearch.ts')
    const panel = wrapper.get('.demo-code__file')
    expect(panel.attributes('role')).toBe('region')
    expect(panel.attributes('aria-labelledby')).toBe(caption.attributes('id'))
    expect(panel.find('.demo-code__path').exists()).toBe(false)
  })

  it('names files of one name by their folders too', async () => {
    const wrapper = await mount(undefined, {
      sources: [source('app/demos/table/parts/Row.vue'), source('app/demos/table/rows/Row.vue')],
    })
    expect(wrapper.findAll('[role="tab"]').map((tab) => tab.text())).toEqual([
      'parts/Row.vue',
      'rows/Row.vue',
    ])
  })
})

describe('the address', () => {
  it('opens the view and the file it names', async () => {
    const wrapper = await mount('/demos/search-as-you-type?view=code&file=UserSearch.vue')
    expect(wrapper.get('[aria-pressed="true"]').text()).toBe('Code')
    expect(wrapper.get('[role="tab"][aria-selected="true"]').text()).toBe('UserSearch.vue')
  })

  it('opens the first file for a file it does not know, and says so', async () => {
    const wrapper = await mount('/demos/search-as-you-type?view=code&file=gone.ts')
    expect(wrapper.get('[role="tab"][aria-selected="true"]').text()).toBe('useUserSearch.ts')
    expect(address()).toBe('?view=code&file=useUserSearch.ts')
  })

  it('opens the example for a view it does not know, and writes nothing', async () => {
    const wrapper = await mount('/demos/search-as-you-type?view=nope')
    expect(wrapper.get('[aria-pressed="true"]').text()).toBe('Preview')
    expect(address()).toBe('?view=nope')
  })

  it('follows the view and the file in place, without a step in the history', async () => {
    const wrapper = await mount()
    const steps = history.length
    await wrapper.findAll('[role="group"] button')[1]!.trigger('click')
    expect(address()).toBe('?view=code&file=useUserSearch.ts')
    await wrapper.findAll('[role="tab"]')[2]!.trigger('click')
    expect(address()).toBe('?view=code&file=user.ts')
    // the example writes nothing
    await wrapper.findAll('[role="group"] button')[0]!.trigger('click')
    expect(address()).toBe('')
    expect(history.length).toBe(steps)
  })

  it('opens the code again on the file shown last', async () => {
    const wrapper = await mount('/demos/search-as-you-type?view=code&file=user.ts')
    const [preview, code] = wrapper.findAll('[role="group"] button')
    await preview!.trigger('click')
    await code!.trigger('click')
    expect(wrapper.get('[role="tab"][aria-selected="true"]').text()).toBe('user.ts')
    expect(address()).toBe('?view=code&file=user.ts')
  })

  it('keeps the rest of the query and the hash', async () => {
    const wrapper = await mount('/demos/search-as-you-type?theme=x#where-the-state-lives')
    await wrapper.findAll('[role="group"] button')[1]!.trigger('click')
    expect(address()).toBe('?theme=x&view=code&file=useUserSearch.ts#where-the-state-lives')
    await wrapper.findAll('[role="group"] button')[0]!.trigger('click')
    expect(address()).toBe('?theme=x#where-the-state-lives')
  })

  it('keeps a hash the browser encodes as the browser shows it', async () => {
    // "café au lait", as the browser shows a heading's id with a space and an accent in its address
    const hash = '#caf%C3%A9%20au%20lait'
    const wrapper = await mount(`/demos/search-as-you-type?view=code&file=user.ts${hash}`)
    expect(address()).toBe(`?view=code&file=user.ts${hash}`)
    const [preview, code] = wrapper.findAll('[role="group"] button')
    await preview!.trigger('click')
    expect(address()).toBe(hash)
    await code!.trigger('click')
    await wrapper.findAll('[role="tab"]')[0]!.trigger('click')
    expect(address()).toBe(`?view=code&file=useUserSearch.ts${hash}`)
  })
})

describe('Copy', () => {
  /** Mounts the element on its code, with a clipboard that takes or refuses what it is given. */
  async function mountWithClipboard(writeText: (text: string) => Promise<void>) {
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText: vi.fn(writeText) } })
    const wrapper = await mount('/demos/search-as-you-type?view=code&file=user.ts')
    const button = wrapper.get('.demo-copy-button')
    const status = wrapper.get('[role="status"]')
    return { wrapper, button, status }
  }

  it('copies the file shown, whole, and says so for two seconds', async () => {
    const { button, status } = await mountWithClipboard(() => Promise.resolve())
    vi.useFakeTimers()
    await button.trigger('click')
    await vi.advanceTimersByTimeAsync(0)
    expect(button.text()).toBe('Copied')
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(sources[2]!.code)
    expect(button.find('.demo-copy-button__tick').exists()).toBe(true)
    expect(status.text()).toBe('Copied user.ts')

    await vi.advanceTimersByTimeAsync(1999)
    expect(button.text()).toBe('Copied')
    await vi.advanceTimersByTimeAsync(1)
    expect(button.text()).toBe('Copy')
  })

  it('says when the clipboard refuses', async () => {
    const { button, status } = await mountWithClipboard(() =>
      Promise.reject(new DOMException('Write permission denied.', 'NotAllowedError')),
    )
    vi.useFakeTimers()
    await button.trigger('click')
    await vi.advanceTimersByTimeAsync(0)
    expect(button.text()).toBe('Copy failed')
    expect(button.find('.demo-copy-button__tick').exists()).toBe(false)
    expect(status.text()).toBe('Could not copy user.ts')
    await vi.advanceTimersByTimeAsync(2000)
    expect(button.text()).toBe('Copy')
  })

  it('reads Copy again at once for another file, and for the one copied when it comes back', async () => {
    const { wrapper, button } = await mountWithClipboard(() => Promise.resolve())
    vi.useFakeTimers()
    await button.trigger('click')
    await vi.advanceTimersByTimeAsync(0)
    expect(button.text()).toBe('Copied')

    const list = wrapper.get('[role="tablist"]')
    const shown = () => wrapper.get('.demo-copy-button')
    await list.trigger('keydown', { key: 'ArrowLeft' })
    expect(wrapper.get('[role="tab"][aria-selected="true"]').text()).toBe('UserSearch.vue')
    expect(shown().text()).toBe('Copy')
    expect(shown().find('.demo-copy-button__tick').exists()).toBe(false)

    await list.trigger('keydown', { key: 'ArrowRight' })
    expect(wrapper.get('[role="tab"][aria-selected="true"]').text()).toBe('user.ts')
    expect(shown().text()).toBe('Copy')
    await vi.advanceTimersByTimeAsync(2000)
    expect(shown().text()).toBe('Copy')
  })
})
