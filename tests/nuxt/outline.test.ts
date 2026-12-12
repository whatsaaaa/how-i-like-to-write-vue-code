import { mountSuspended } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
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

  it('keeps the ids the page gave, and gives the others one from their words', () => {
    const text = body(`
      <h2 id="kept">Four states, one status</h2>
      <h2>Four states, one <code>status</code></h2>
      <h3>  Marko Petrović's
        orders  </h3>
      <h2>Đorđević: 3 chairs!</h2>
      <h2>…</h2>
    `)
    const ids = readDemoOutline(text).flatMap((section) => [
      section.id,
      ...section.sections.map((sub) => sub.id),
    ])
    expect(ids).toEqual([
      'kept',
      'four-states-one-status',
      'marko-petrovic-s-orders',
      'đorđevic-3-chairs',
      'section',
    ])
    expect([...text.querySelectorAll('h2, h3')].map((heading) => heading.id)).toEqual([
      'kept',
      'four-states-one-status',
      'marko-petrovic-s-orders',
      'đorđevic-3-chairs',
      'section',
    ])
    // the words as they read, with the space of the markup taken out
    expect(readDemoOutline(text)[1]?.sections[0]?.text).toBe("Marko Petrović's orders")
  })

  it('numbers an id that is taken, in the page or by a heading before it', () => {
    body('<p id="files">Taken outside the text.</p>')
    const text = body('<h2>Files</h2><h2>Files</h2><h3>Files</h3><h2 id="files-3">Kept</h2>')
    expect(readDemoOutline(text).map((section) => section.id)).toEqual([
      'files-2',
      'files-4',
      'files-3',
    ])
    expect(readDemoOutline(text)[1]?.sections).toEqual([{ id: 'files-5', text: 'Files' }])
  })

  it('gives the same ids every time it reads the same text', () => {
    const html = '<h2>Getters</h2><h3>Open orders</h3><h2>Getters</h2>'
    const text = body(html)
    const first = readDemoOutline(text)
    text.remove()
    expect(readDemoOutline(body(html))).toEqual(first)
    expect(first.map((section) => section.id)).toEqual(['getters', 'getters-2'])
  })

  it('makes an h3 before the first section a section of its own', () => {
    const text = body('<h3>First</h3><h3>Second</h3><h2>Section</h2><h3>Sub</h3>')
    expect(readDemoOutline(text)).toEqual([
      { id: 'first', text: 'First', sections: [] },
      { id: 'second', text: 'Second', sections: [] },
      { id: 'section', text: 'Section', sections: [{ id: 'sub', text: 'Sub' }] },
    ])
  })
})

describe('the outline of a DemoShowcase', () => {
  /** An explanation of as many sections as given, the second with two sub-sections. */
  const sections = (count: number) => () =>
    Array.from({ length: count }, (_, index) => [
      h('h2', index === 0 ? { id: 'opening' } : {}, `Section ${index + 1}`),
      h('p', 'Text.'),
      ...(index === 1 ? [h('h3', 'A sub-section'), h('h3', { id: 'kept' }, 'Another')] : []),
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

  /** The buttons that open the outline: one in the bar, one for the layout in one column. */
  const buttons = (wrapper: Awaited<ReturnType<typeof mount>>) =>
    wrapper.findAll('button').filter((button) => button.text() === 'Outline')

  it('is there for a text of six sections or more', async () => {
    expect(buttons(await mount(6))).toHaveLength(2)
    expect(buttons(await mount(9))).toHaveLength(2)
  })

  it('is not there for a shorter text', async () => {
    expect(buttons(await mount(5))).toHaveLength(0)
    expect(buttons(await mount(0))).toHaveLength(0)
  })

  it('stands in the bar of the text, before the tag, and after the head for one column', async () => {
    const wrapper = await mount(6)
    const [inBar, inRow] = buttons(wrapper)
    expect(inBar?.element.closest('.demo-showcase__bar--text')).not.toBeNull()
    expect(inBar?.element.closest('.demo-showcase__outline')?.nextElementSibling).toBe(
      wrapper.get('.demo-showcase__kind').element,
    )
    const row = inRow?.element.closest('.demo-showcase__outline-row')
    expect(row?.previousElementSibling).toBe(wrapper.get('.demo-showcase__head').element)
    expect(row?.nextElementSibling).toBe(wrapper.get('.demo-showcase__body').element)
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
      'opening',
      'section-2',
      'a-sub-section',
      'kept',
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
    ).toEqual(['#a-sub-section', '#kept'])
  })

  it('follows the text when it changes', async () => {
    const wrapper = await mount(5)
    const text = wrapper.get('.demo-showcase__body').element
    const heading = document.createElement('h2')
    heading.textContent = 'A section more'
    text.append(heading)
    await flushPromises()
    expect(buttons(wrapper)).toHaveLength(2)
    expect(heading.id).toBe('a-section-more')
  })
})
