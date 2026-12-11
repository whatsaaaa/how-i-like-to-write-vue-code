import { mountSuspended } from '@nuxt/test-utils/runtime'
import { flushPromises, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, ref, type Component } from 'vue'
import DemoShowcase from '~/components/demo/Showcase.vue'
import BreakingExample from '../fixtures/stage/app/examples/BreakingExample.vue'
import SlowExample from '../fixtures/stage/app/examples/SlowExample.vue'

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
  given: Omit<Partial<typeof slots>, 'example'> & {
    example?: (props: { scenario: string | undefined }) => unknown
  } = slots,
) {
  await useRouter().replace(route)
  await flushPromises()
  history.replaceState(history.state, '', route)
  const wrapper = await mountSuspended(DemoShowcase, {
    props: { ...props, ...overrides },
    slots: given,
    route,
    // in the page, where the focus can be
    attachTo: document.body,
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
  vi.restoreAllMocks()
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
    expect(wrapper.get('.demo-showcase__preview').attributes('hidden')).toBeUndefined()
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
    expect(wrapper.get('.demo-showcase__preview').attributes('hidden')).toBeDefined()
    expect(wrapper.get('.demo-stage .example').text()).toBe('running')

    await preview!.trigger('click')
    expect(wrapper.get('.demo-showcase__preview').attributes('hidden')).toBeUndefined()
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

/** An example that counts the presses of its button: it has a state that a new start loses. */
const Counter = defineComponent(() => {
  const count = ref(0)
  return () => h('button', { class: 'counter', onClick: () => (count.value += 1) }, count.value)
})

/** Mounts the element with the example given, in the page, where the focus can be. */
const mountWith = (example: Component, overrides: Record<string, unknown> = {}) =>
  mount(undefined, overrides, { ...slots, example: () => h(example) })

/** The bar's Reset. */
const resetIn = (wrapper: VueWrapper) =>
  wrapper
    .get('.demo-showcase__bar')
    .findAll('button')
    .find((button) => button.text() === 'Reset')

describe('Reset', () => {
  it('stands at the end of the bar while the example shows, and not while the code does', async () => {
    const wrapper = await mount()
    const bar = wrapper.get('.demo-showcase__stage > .demo-showcase__bar')
    expect(bar.findAll('button').map((button) => button.text())).toEqual([
      'Preview',
      'Code',
      'Reset',
    ])
    await bar.findAll('button')[1]!.trigger('click')
    expect(bar.findAll('button').map((button) => button.text())).toEqual(['Preview', 'Code'])
  })

  it('starts the example again from nothing, says so, and keeps the focus', async () => {
    const wrapper = await mountWith(Counter)
    await wrapper.get('.counter').trigger('click')
    await wrapper.get('.counter').trigger('click')
    expect(wrapper.get('.counter').text()).toBe('2')

    const reset = resetIn(wrapper)!
    const button: HTMLElement = reset.element
    button.focus()
    await reset.trigger('click')
    await flushPromises()
    expect(wrapper.get('.counter').text()).toBe('0')
    expect(wrapper.get('[role="status"]').text()).toBe('Example reset')
    expect(document.activeElement).toBe(resetIn(wrapper)!.element)
  })

  it('is what reset() does', async () => {
    const wrapper = await mountWith(Counter)
    await wrapper.get('.counter').trigger('click')
    expect(wrapper.get('.counter').text()).toBe('1')
    const { reset } = wrapper.vm as unknown as { reset: () => void }
    reset()
    await flushPromises()
    expect(wrapper.get('.counter').text()).toBe('0')
    expect(wrapper.get('[role="status"]').text()).toBe('Example reset')
  })
})

describe('the example stopped', () => {
  /**
   * Mounts an example that throws, and records what reaches the app's own error handling, and
   * what the console is given.
   */
  async function mountBreaking(example: Component = BreakingExample) {
    const reached = vi.fn()
    const unhook = useNuxtApp().hook('vue:error', reached)
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {})
    const wrapper = await mountWith(example)
    return { wrapper, reached, logged, unhook }
  }

  it('shows that it stopped, and why, in place of the example', async () => {
    const { wrapper, reached, unhook } = await mountBreaking()
    await wrapper.get('.demo-stage button').trigger('click')
    const callout = wrapper.get('.demo-stage [role="alert"]')
    expect(callout.classes()).toEqual(expect.arrayContaining(['ws-callout', 'ws-callout--danger']))
    expect(callout.get('.ws-callout__title').text()).toBe('The example stopped')
    expect(callout.get('code').text()).toBe('TypeError: The example broke on purpose')
    expect(callout.get('button').text()).toBe('Reset example')
    expect(wrapper.find('.demo-stage__example').exists()).toBe(false)
    // the error goes no further than the element
    expect(reached).not.toHaveBeenCalled()
    unhook()
  })

  it('gives the console the error itself, with its stack, for the developer', async () => {
    const { wrapper, logged, unhook } = await mountBreaking()
    expect(logged).not.toHaveBeenCalled()
    await wrapper.get('.demo-stage button').trigger('click')
    // what the example threw: the error, not its message, as the stack is in the error
    expect(logged).toHaveBeenCalledOnce()
    const [error] = logged.mock.calls[0]!
    expect(error).toBeInstanceOf(TypeError)
    expect((error as TypeError).message).toBe('The example broke on purpose')
    expect((error as TypeError).stack).toContain('BreakingExample')
    unhook()
  })

  it('stops an example that throws as it starts', async () => {
    const Throwing = defineComponent(() => {
      throw new RangeError('No room to start')
    })
    const { wrapper, reached, unhook } = await mountBreaking(Throwing)
    expect(wrapper.get('[role="alert"] code').text()).toBe('RangeError: No room to start')
    expect(reached).not.toHaveBeenCalled()
    unhook()
  })

  it('starts again with Reset example, says so, and gives the focus to Reset', async () => {
    const { wrapper, unhook } = await mountBreaking()
    await wrapper.get('.demo-stage button').trigger('click')
    await wrapper.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(wrapper.get('.demo-stage button').text()).toBe('Break the example')
    expect(wrapper.get('[role="status"]').text()).toBe('Example reset')
    expect(document.activeElement).toBe(resetIn(wrapper)!.element)
    unhook()
  })

  it('starts again with the bar’s Reset too', async () => {
    const { wrapper, unhook } = await mountBreaking()
    await wrapper.get('.demo-stage button').trigger('click')
    await resetIn(wrapper)!.trigger('click')
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(wrapper.get('.demo-stage button').text()).toBe('Break the example')
    unhook()
  })

  it('leaves the code and the text usable', async () => {
    const { wrapper, unhook } = await mountBreaking()
    await wrapper.get('.demo-stage button').trigger('click')
    const [preview, code] = wrapper.get('[role="group"]').findAll('button')
    await code!.trigger('click')
    expect(wrapper.get('.demo-code').attributes('hidden')).toBeUndefined()
    await wrapper.findAll('[role="tab"]')[2]!.trigger('click')
    expect(wrapper.get('.demo-code__path').text()).toBe('app/demos/user-search/user.ts')
    expect(wrapper.get('[role="region"][aria-label="Explanation"] h1').text()).toBe(
      'Search as you type',
    )

    // and the example is still stopped when it shows again
    await preview!.trigger('click')
    expect(wrapper.get('[role="alert"] .ws-callout__title').text()).toBe('The example stopped')
    unhook()
  })
})

describe('the example loading', () => {
  /*
   * How many times the stage has "Loading example" in it. The stylesheet shows it once the example
   * has been loading for 200 ms, which the browser tests measure.
   */
  const said = (wrapper: VueWrapper) =>
    wrapper.get('.demo-stage').text().split('Loading example').length - 1

  it('says it is loading, once and to everyone, while an async example starts', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const wrapper = await mount(undefined, {}, { example: () => h(SlowExample, { delay: 1000 }) })
    expect(wrapper.find('.slow-example').exists()).toBe(false)
    expect(said(wrapper)).toBe(1)
    // nothing in the panel is kept from a screen reader
    expect(wrapper.find('.demo-stage [aria-hidden="true"]').exists()).toBe(false)

    await vi.advanceTimersByTimeAsync(1000)
    await flushPromises()
    expect(wrapper.get('.slow-example').text()).toBe('The slow example has started.')
    expect(said(wrapper)).toBe(0)
  })

  it('loads again after Reset', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const wrapper = await mount(undefined, {}, { example: () => h(SlowExample, { delay: 300 }) })
    await vi.advanceTimersByTimeAsync(300)
    await flushPromises()
    expect(wrapper.find('.slow-example').exists()).toBe(true)
    expect(said(wrapper)).toBe(0)

    await resetIn(wrapper)!.trigger('click')
    expect(wrapper.find('.slow-example').exists()).toBe(false)
    expect(said(wrapper)).toBe(1)
    await vi.advanceTimersByTimeAsync(300)
    await flushPromises()
    expect(wrapper.find('.slow-example').exists()).toBe(true)
    expect(said(wrapper)).toBe(0)
  })

  it('says it is loading while a client-only example has rendered nothing, until it renders', async () => {
    // an example that renders nothing at first, as a client-only one does while its file loads
    const loaded = ref(false)
    const Late = defineComponent(
      () => () => (loaded.value ? h('p', { class: 'late' }, 'The example') : null),
    )
    const wrapper = await mountWith(Late)
    await flushPromises()
    expect(said(wrapper)).toBe(1)

    loaded.value = true
    await flushPromises()
    expect(wrapper.get('.late').text()).toBe('The example')
    expect(said(wrapper)).toBe(0)
  })

  it('never says it again once the example has rendered, though it hides what it showed', async () => {
    // a message that shows, then hides itself, as a "Saved" note does
    const visible = ref(true)
    const Note = defineComponent(
      () => () => (visible.value ? h('p', { class: 'note' }, 'Saved') : null),
    )
    const wrapper = await mountWith(Note)
    await flushPromises()
    expect(wrapper.get('.note').text()).toBe('Saved')

    visible.value = false
    await flushPromises()
    expect(wrapper.find('.note').exists()).toBe(false)
    expect(said(wrapper)).toBe(0)
  })

  /** Mounts an example whose root is the element given, with nothing in it. */
  const mountRoot = async (tag: string, layout = 'top') => {
    const Root = defineComponent(() => () => h(tag))
    const wrapper = await mountWith(Root, { layout })
    await flushPromises()
    return wrapper
  }

  it('waits on the lone empty span or div a client-only example stands in with', async () => {
    for (const tag of ['span', 'div']) expect(said(await mountRoot(tag))).toBe(1)
  })

  it('counts any other element as rendered, an input in the middle of the panel too', async () => {
    const tags = ['input', 'img', 'svg', 'canvas', 'video', 'iframe', 'textarea', 'select', 'p']
    for (const tag of tags) expect(said(await mountRoot(tag)), tag).toBe(0)
    expect(said(await mountRoot('input', 'center'))).toBe(0)
  })
})

describe('a whole page in a frame', () => {
  const mountFrame = () =>
    mount(
      undefined,
      { kind: 'page', frame: '/sandbox/user-search', layout: 'center' },
      { lead: slots.lead, default: slots.default },
    )

  it('shows the page in a frame that fills the panel, named by the title', async () => {
    const wrapper = await mountFrame()
    const frame = wrapper.get('.demo-stage iframe')
    expect(frame.attributes('src')).toBe('/sandbox/user-search')
    expect(frame.attributes('title')).toBe('Search as you type')
    expect(wrapper.get('.demo-stage').attributes('data-layout')).toBe('fill')
  })

  it('has a link that opens the page alone, before Reset, while the page shows', async () => {
    const wrapper = await mountFrame()
    const bar = wrapper.get('.demo-showcase__stage > .demo-showcase__bar')
    const open = bar.get('a')
    expect(open.text()).toBe('Open')
    expect(open.attributes('href')).toBe('/sandbox/user-search')
    expect(bar.get('.demo-showcase__actions').text()).toBe('OpenReset')

    await bar.findAll('button')[1]!.trigger('click')
    expect(bar.find('a').exists()).toBe(false)
  })

  it('loads the page again with Reset, and says so', async () => {
    const wrapper = await mountFrame()
    const before = wrapper.get('.demo-stage iframe').element
    await resetIn(wrapper)!.trigger('click')
    await flushPromises()
    const after = wrapper.get('.demo-stage iframe').element
    expect(after).not.toBe(before)
    expect(after.getAttribute('src')).toBe('/sandbox/user-search')
    expect(wrapper.get('[role="status"]').text()).toBe('Example reset')
  })
})

describe('the scenarios', () => {
  const scenarios = [
    { id: 'answers', label: 'Answers' },
    { id: 'slow', label: 'Slow' },
    { id: 'empty', label: 'Empty' },
    { id: 'fails', label: 'Fails' },
  ]

  /** An example that shows the scenario it is handed, and counts the presses of its button. */
  const ScenarioExample = defineComponent({
    props: { scenario: { type: String, default: undefined } },
    setup(props) {
      const count = ref(0)
      return () => [
        h('p', { class: 'scenario' }, props.scenario ?? '(none)'),
        h('button', { class: 'counter', onClick: () => (count.value += 1) }, count.value),
      ]
    },
  })

  const withScenario = {
    ...slots,
    example: ({ scenario }: { scenario: string | undefined }) => h(ScenarioExample, { scenario }),
  }

  /** The element with the scenarios given, and its example showing the scenario it is handed. */
  const mountScenarios = (overrides: Record<string, unknown> = {}) =>
    mount(undefined, { scenarios, ...overrides }, withScenario)

  const group = (wrapper: VueWrapper) => wrapper.find('[role="group"][aria-labelledby]')
  const pressed = (wrapper: VueWrapper) =>
    group(wrapper)
      .findAll('button')
      .filter((button) => button.attributes('aria-pressed') === 'true')
      .map((button) => button.text())
  const choose = (wrapper: VueWrapper, label: string) =>
    group(wrapper)
      .findAll('button')
      .find((button) => button.text() === label)!
      .trigger('click')

  /**
   * The scenario the cookie carries with a request to the address, if any. A page sees the cookies
   * that go with its own address, so this reads them with the page at that address for a moment.
   */
  function cookieFor(path: string) {
    const here = location.pathname + location.search + location.hash
    history.replaceState(history.state, '', path)
    try {
      return document.cookie
        .split('; ')
        .find((pair) => pair.startsWith(`${DEMO_SCENARIO_COOKIE}=`))
        ?.slice(DEMO_SCENARIO_COOKIE.length + 1)
    } finally {
      history.replaceState(history.state, '', here)
    }
  }

  /** The scenario the cookie carries to the demo's server, if any. */
  const cookie = () => cookieFor('/api/demos/user-search')

  /** A cookie left from before, as a demo on Fails leaves it. */
  const leaveFails = () => {
    document.cookie = `${DEMO_SCENARIO_COOKIE}=fails; Path=/api/demos/`
  }

  /** Tells the page that its tab went to the background, or came back. */
  function setVisibility(state: DocumentVisibilityState) {
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state)
    document.dispatchEvent(new Event('visibilitychange'))
  }

  afterEach(() => {
    document.cookie = `${DEMO_SCENARIO_COOKIE}=; Path=/api/demos/; Expires=${new Date(0).toUTCString()}`
  })

  it('has no bar, hands the example no scenario and leaves the cookie alone without scenarios', async () => {
    leaveFails()
    const wrapper = await mount(undefined, {}, withScenario)
    expect(wrapper.find('.demo-scenario-bar').exists()).toBe(false)
    expect(group(wrapper).exists()).toBe(false)
    expect(wrapper.get('.scenario').text()).toBe('(none)')
    expect(cookie()).toBe('fails')
  })

  it('draws a group named Scenario at the foot of the example, with the first pressed', async () => {
    const wrapper = await mountScenarios()
    const bar = wrapper.get('.demo-showcase__preview > .demo-scenario-bar')
    expect(bar.element.previousElementSibling?.classList).toContain('demo-stage')
    const named = group(wrapper)
    const label = wrapper.get(`#${named.attributes('aria-labelledby')}`)
    expect(label.text()).toBe('Scenario')
    expect(named.findAll('button').map((button) => button.text())).toEqual([
      'Answers',
      'Slow',
      'Empty',
      'Fails',
    ])
    expect(pressed(wrapper)).toEqual(['Answers'])
    expect(wrapper.get('.scenario').text()).toBe('answers')
  })

  it('has no bar for an empty list of scenarios', async () => {
    const wrapper = await mountScenarios({ scenarios: [] })
    expect(wrapper.find('.demo-scenario-bar').exists()).toBe(false)
    expect(wrapper.get('.scenario').text()).toBe('(none)')
  })

  it('hides the bar with the example while the code shows', async () => {
    const wrapper = await mountScenarios()
    const [, code] = wrapper.get('[role="group"][aria-label="View"]').findAll('button')
    await code!.trigger('click')
    expect(wrapper.get('.demo-scenario-bar').element.closest('[hidden]')).not.toBeNull()
  })

  it('hands the example the scenario chosen, and writes it in the cookie', async () => {
    const wrapper = await mountScenarios()
    expect(cookie()).toBe('answers')
    await choose(wrapper, 'Slow')
    expect(pressed(wrapper)).toEqual(['Slow'])
    expect(wrapper.get('.scenario').text()).toBe('slow')
    expect(cookie()).toBe('slow')
    await choose(wrapper, 'Fails')
    expect(wrapper.get('.scenario').text()).toBe('fails')
    expect(cookie()).toBe('fails')
  })

  it('opens on the first scenario, whatever the cookie says from before', async () => {
    leaveFails()
    const wrapper = await mountScenarios()
    expect(pressed(wrapper)).toEqual(['Answers'])
    expect(cookie()).toBe('answers')
  })

  it('binds the scenario with v-model:scenario', async () => {
    const wrapper = await mountScenarios({ scenario: 'empty' })
    expect(pressed(wrapper)).toEqual(['Empty'])
    expect(wrapper.get('.scenario').text()).toBe('empty')
    expect(cookie()).toBe('empty')

    await choose(wrapper, 'Fails')
    expect(wrapper.emitted('update:scenario')).toEqual([['fails']])

    await wrapper.setProps({ scenario: 'slow' })
    expect(pressed(wrapper)).toEqual(['Slow'])
    expect(wrapper.get('.scenario').text()).toBe('slow')
    expect(cookie()).toBe('slow')
  })

  it('takes the first scenario for one it does not know', async () => {
    const wrapper = await mountScenarios({ scenario: 'gone' })
    expect(pressed(wrapper)).toEqual(['Answers'])
    expect(wrapper.get('.scenario').text()).toBe('answers')
  })

  it('keeps the scenario through Reset, which starts the example again', async () => {
    const wrapper = await mountScenarios()
    await choose(wrapper, 'Empty')
    await wrapper.get('.counter').trigger('click')
    expect(wrapper.get('.counter').text()).toBe('1')

    await resetIn(wrapper)!.trigger('click')
    await flushPromises()
    expect(wrapper.get('.counter').text()).toBe('0')
    expect(pressed(wrapper)).toEqual(['Empty'])
    expect(wrapper.get('.scenario').text()).toBe('empty')
    expect(cookie()).toBe('empty')
  })

  it('sends the cookie with the demo routes’ requests only, never with a page’s', async () => {
    const wrapper = await mountScenarios()
    await choose(wrapper, 'Fails')
    expect(cookieFor('/api/demos/user-search?q=ma')).toBe('fails')
    expect(cookieFor('/demos/search-as-you-type')).toBeUndefined()
    expect(cookieFor('/')).toBeUndefined()
    expect(cookieFor('/api/users')).toBeUndefined()
  })

  it('takes the cookie away for good as the reader leaves for another page in the app', async () => {
    const wrapper = await mountScenarios()
    await choose(wrapper, 'Fails')
    const router = useRouter()

    // a heading of the text is still this page
    await router.push('/demos/search-as-you-type#files')
    expect(cookie()).toBe('fails')
    // a navigation stopped on its way leaves the reader here
    const stopAll = router.beforeEach(() => false)
    await router.push('/')
    stopAll()
    expect(cookie()).toBe('fails')

    // gone once the next page is on its way, while this demo is still in the page
    await router.push('/')
    expect(wrapper.exists()).toBe(true)
    expect(cookie()).toBeUndefined()
    await choose(wrapper, 'Slow')
    setVisibility('hidden')
    setVisibility('visible')
    window.dispatchEvent(new Event('pageshow'))
    expect(cookie()).toBeUndefined()
  })

  it('takes the cookie away with the demo, so another page is answered as usual', async () => {
    const wrapper = await mountScenarios()
    await choose(wrapper, 'Fails')
    wrapper.unmount()
    expect(cookie()).toBeUndefined()
  })

  it('takes the cookie away while the page is left or in the background, and back with it', async () => {
    const wrapper = await mountScenarios()
    await choose(wrapper, 'Slow')

    window.dispatchEvent(new Event('pagehide'))
    expect(cookie()).toBeUndefined()
    window.dispatchEvent(new Event('pageshow'))
    expect(cookie()).toBe('slow')

    setVisibility('hidden')
    expect(cookie()).toBeUndefined()
    // a scenario chosen meanwhile waits for the page to show again
    await choose(wrapper, 'Empty')
    expect(cookie()).toBeUndefined()
    setVisibility('visible')
    expect(cookie()).toBe('empty')
  })
})
