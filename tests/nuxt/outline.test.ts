import { mountSuspended } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import type { Window as HappyWindow } from 'happy-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { h, nextTick } from 'vue'
import DemoShowcase from '~/components/demo/Showcase.vue'
import { readDemoOutline } from '~/utils/demoOutline'
import counterTs from '../fixtures/demo-pages/counter.ts?source'

const mounted: { unmount: () => void }[] = []

/** An explanation, rendered on its own in the page, as the showcase's body is. */
function body(html: string) {
  const element = document.createElement('div')
  element.innerHTML = html
  document.body.append(element)
  mounted.push({ unmount: () => element.remove() })
  return element
}

afterEach(() => {
  for (const wrapper of mounted.splice(0)) wrapper.unmount()
})

describe('readDemoOutline', () => {
  it('lists the sections, each with the sub-sections after it, in the order of the text', () => {
    const text = body(`
      <h2 id="a">What the store holds</h2><p>Text.</p>
      <h3 id="b">Open orders</h3>
      <h3 id="c">Orders by city</h3>
      <h2 id="d">Actions</h2>
      <h3 id="e">Adding an order</h3>
    `)
    expect(readDemoOutline(text)).toEqual([
      {
        id: 'a',
        text: 'What the store holds',
        sections: [
          { id: 'b', text: 'Open orders' },
          { id: 'c', text: 'Orders by city' },
        ],
      },
      { id: 'd', text: 'Actions', sections: [{ id: 'e', text: 'Adding an order' }] },
    ])
  })

  it('lists the headings by the ids the page gave them, and leaves the text as it was', () => {
    const text = body(`
      <h2 id="kept">Four states, one <code>status</code></h2>
      <h3>Without an id</h3>
      <h3 id="orders">  Marko Petrović's
        orders  </h3>
      <h2>Without an id either</h2>
    `)
    const before = text.innerHTML
    // the words as they read, with the space of the markup taken out
    expect(readDemoOutline(text)).toEqual([
      {
        id: 'kept',
        text: 'Four states, one status',
        sections: [{ id: 'orders', text: "Marko Petrović's orders" }],
      },
    ])
    expect(text.innerHTML).toBe(before)
  })

  it('makes an h3 before the first section a section of its own', () => {
    const text = body(
      '<h3 id="first">First</h3><h3 id="second">Second</h3><h2 id="section">Section</h2><h3 id="sub">Sub</h3>',
    )
    expect(readDemoOutline(text)).toEqual([
      { id: 'first', text: 'First', sections: [] },
      { id: 'second', text: 'Second', sections: [] },
      { id: 'section', text: 'Section', sections: [{ id: 'sub', text: 'Sub' }] },
    ])
  })
})

describe('the outline of a DemoShowcase', () => {
  // the page has its two halves, whose bar of the text holds the outline
  beforeEach(() => {
    const happyWindow = window as unknown as HappyWindow
    happyWindow.happyDOM.setViewport({ width: 1440, height: 900 })
  })

  /** An explanation of as many sections as given, the second with two sub-sections. */
  const sections = (count: number) => () =>
    Array.from({ length: count }, (_, index) => [
      h('h2', { id: `section-${index + 1}` }, `Section ${index + 1}`),
      h('p', 'Text.'),
      ...(index === 1
        ? [h('h3', { id: 'a-sub-section' }, 'A sub-section'), h('h3', { id: 'another' }, 'Another')]
        : []),
    ]).flat()

  async function mount(count: number) {
    const wrapper = await mountSuspended(DemoShowcase, {
      props: { title: 'A long explanation', kind: 'store', sources: [counterTs] },
      slots: { default: sections(count) },
      attachTo: document.body,
    })
    mounted.push(wrapper)
    await flushPromises()
    return wrapper
  }

  /** The buttons that open the outline: the one in the bar, where the text has one. */
  const buttons = (wrapper: Awaited<ReturnType<typeof mount>>) =>
    wrapper.findAll('button').filter((button) => button.text() === 'Outline')

  it('is there for a text of six sections or more', async () => {
    expect(buttons(await mount(6))).toHaveLength(1)
    expect(buttons(await mount(9))).toHaveLength(1)
  })

  it('is not there for a shorter text', async () => {
    expect(buttons(await mount(5))).toHaveLength(0)
    expect(buttons(await mount(0))).toHaveLength(0)
  })

  it('stands in the bar of the text, before the tag', async () => {
    const wrapper = await mount(6)
    const [button] = buttons(wrapper)
    expect(button?.element.closest('.demo-showcase__bar--text')).not.toBeNull()
    expect(button?.element.nextElementSibling).toBe(wrapper.get('.demo-showcase__kind').element)
  })

  it('opens a navigation named Outline that links to each heading by its id', async () => {
    const wrapper = await mount(6)
    expect(document.querySelector('nav')).toBeNull()
    await buttons(wrapper)[0]!.trigger('click')
    await nextTick()

    const button = buttons(wrapper)[0]!
    expect(button.attributes('aria-expanded')).toBe('true')
    const nav = document.querySelector('nav[aria-label="Outline"]')
    expect(nav).not.toBeNull()
    // the dialog the navigation is in is the one the button opens
    expect(nav!.closest('[role="dialog"]')?.id).toBe(button.attributes('aria-controls'))

    const headings = [...wrapper.get('.demo-showcase__body').element.querySelectorAll('h2, h3')]
    const links = [...nav!.querySelectorAll('a')]
    expect(links.map((link) => link.textContent?.trim())).toEqual(
      headings.map((heading) => heading.textContent),
    )
    expect(links.map((link) => link.getAttribute('href'))).toEqual(
      headings.map((heading) => `#${heading.id}`),
    )
    expect(headings.map((heading) => heading.id)).toEqual([
      'section-1',
      'section-2',
      'a-sub-section',
      'another',
      'section-3',
      'section-4',
      'section-5',
      'section-6',
    ])
    // the sub-sections are a list in the item of their section
    expect(nav!.querySelectorAll(':scope > ol > li')).toHaveLength(6)
    expect(
      [...nav!.querySelectorAll(':scope > ol > li:nth-child(2) > ol a')].map((link) =>
        link.getAttribute('href'),
      ),
    ).toEqual(['#a-sub-section', '#another'])
  })

  it('follows the text when it changes', async () => {
    const wrapper = await mount(5)
    const text = wrapper.get('.demo-showcase__body').element
    const heading = document.createElement('h2')
    heading.id = 'a-section-more'
    heading.textContent = 'A section more'
    text.append(heading)
    await flushPromises()
    expect(buttons(wrapper)).toHaveLength(1)
  })
})
