import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, it } from 'vitest'
import { h } from 'vue'
import DemoShowcase from '~/components/demo/Showcase.vue'

const slots = {
  example: () => h('p', { class: 'example' }, 'running'),
  lead: () => 'What the demo is.',
  default: () => h('h2', 'A section'),
}

describe('DemoShowcase', () => {
  it('is an article named by its title, the h1', async () => {
    const wrapper = await mountSuspended(DemoShowcase, {
      props: { title: 'Search as you type', kind: 'composable' },
      slots,
    })
    const article = wrapper.get('article')
    const title = wrapper.get('h1')
    expect(title.text()).toBe('Search as you type')
    expect(article.attributes('aria-labelledby')).toBe(title.attributes('id'))
  })

  it('puts the example in a section named by its bar, and the text in a region', async () => {
    const wrapper = await mountSuspended(DemoShowcase, {
      props: { title: 'Search as you type', kind: 'composable' },
      slots,
    })
    const stage = wrapper.get('section')
    expect(wrapper.get(`#${stage.attributes('aria-labelledby')}`).text()).toBe('Example')
    expect(stage.find('.example').exists()).toBe(true)

    const text = wrapper.get('[role="region"]')
    expect(text.attributes('aria-label')).toBe('Explanation')
    expect(text.get('h1 + p').text()).toBe('What the demo is.')
    expect(text.get('.ws-prose h2').text()).toBe('A section')
  })

  it('shows the kind as a tag', async () => {
    const wrapper = await mountSuspended(DemoShowcase, {
      props: { title: 'Search as you type', kind: 'store' },
      slots,
    })
    expect(wrapper.get('.demo-showcase__kind').text()).toBe('store')
  })

  it('takes its path from the route, or from the prop', async () => {
    const fromRoute = await mountSuspended(DemoShowcase, {
      props: { title: 'Search as you type', kind: 'composable' },
      slots,
      route: '/demos/search-as-you-type',
    })
    const parts = (wrapper: typeof fromRoute) =>
      wrapper.findAll('.ws-crumb > span').map((part) => part.text())
    expect(parts(fromRoute)).toEqual(['demos', 'search-as-you-type'])

    const fromProp = await mountSuspended(DemoShowcase, {
      props: { title: 'Search as you type', kind: 'composable', path: ['demos', 'composables'] },
      slots,
    })
    expect(parts(fromProp)).toEqual(['demos', 'composables'])
  })

  it('leaves out the lead and the body it is not given', async () => {
    const wrapper = await mountSuspended(DemoShowcase, {
      props: { title: 'Search as you type', kind: 'composable' },
      slots: { example: slots.example },
    })
    expect(wrapper.find('h1 + p').exists()).toBe(false)
    expect(wrapper.find('.demo-showcase__body').exists()).toBe(false)
  })

  it('places the example as its layout says', async () => {
    const wrapper = await mountSuspended(DemoShowcase, {
      props: { title: 'Search as you type', kind: 'composable', layout: 'center' },
      slots,
    })
    expect(wrapper.get('.demo-stage').attributes('data-layout')).toBe('center')
  })
})
