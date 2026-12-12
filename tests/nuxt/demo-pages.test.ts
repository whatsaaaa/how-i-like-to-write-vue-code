import routes from '#build/routes'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, type Component } from 'vue'
import type { RouteRecordRaw } from 'vue-router'
import DemoRef from '~/components/demo/Ref.vue'
import DemoShowcase from '~/components/demo/Showcase.vue'
import counterTs from '../fixtures/demo-pages/counter.ts?source'
import MissingRegion from '../fixtures/demo-pages/MissingRegion.vue'

/** A route and the routes nested in it, with their whole paths. */
function flatten(route: RouteRecordRaw, parent = ''): RouteRecordRaw[] {
  const path = route.path.startsWith('/') ? route.path : `${parent}/${route.path}`
  return [{ ...route, path }, ...(route.children ?? []).flatMap((child) => flatten(child, path))]
}

/**
 * Every demo page, as the app's router serves it: each route under /demos/. A new page there is
 * in the list without a change here.
 */
const demoRoutes = (routes as RouteRecordRaw[])
  .flatMap((route) => flatten(route))
  .filter((route) => route.path.startsWith('/demos/'))

/** The page a route shows, once its file has loaded. */
async function pageOf(route: RouteRecordRaw): Promise<Component> {
  const page = route.component
  if (!page) throw new Error(`${route.path} shows no page`)
  if (typeof page !== 'function') return page
  const loaded = await (page as () => Promise<Component | { default: Component }>)()
  return 'default' in loaded ? loaded.default : loaded
}

/**
 * Renders a page at its address, and gives what went wrong while it did: what it threw, what Vue
 * warned of, what it logged as an error or a warning, such as an example that the stage stopped,
 * and a heading of its explanation without an id, which its outline cannot link to. A page that
 * renders as it should gives nothing.
 */
async function render(page: Component, path: string) {
  const problems: string[] = []
  const log =
    (kind: string) =>
    (...args: unknown[]) => {
      problems.push(`${kind}: ${args.map(String).join(' ')}`)
    }
  const spies = [
    vi.spyOn(console, 'error').mockImplementation(log('Logged an error')),
    vi.spyOn(console, 'warn').mockImplementation(log('Logged a warning')),
  ]
  try {
    const wrapper = await mountSuspended(page, {
      route: path,
      global: { config: { warnHandler: (message) => problems.push(`Warned: ${message}`) } },
    })
    await flushPromises()
    for (const heading of wrapper.findAll(
      '[aria-label="Explanation"] h2, [aria-label="Explanation"] h3',
    )) {
      if (!heading.element.id)
        problems.push(`A heading without an id: ${heading.element.outerHTML}`)
    }
    wrapper.unmount()
  } catch (error) {
    problems.push(`Threw: ${String(error)}`)
  } finally {
    for (const spy of spies) spy.mockRestore()
  }
  return problems
}

describe('every demo page', () => {
  it('is found', () => {
    expect(demoRoutes.map((route) => route.path)).toContain('/demos/search-as-you-type')
  })

  for (const route of demoRoutes) {
    it(`${route.path} renders without an error or a warning`, async () => {
      if (route.path.includes(':')) {
        throw new Error(`${route.path} takes parameters: render it at each address it serves`)
      }
      expect(await render(await pageOf(route), route.path)).toEqual([])
    })
  }
})

describe('the check of a demo page', () => {
  // each page here is rendered at the home page's address, a route the router has
  it('fails on a snippet of a region the file does not have', async () => {
    expect(await render(MissingRegion, '/')).toContainEqual(
      expect.stringMatching(
        /^Threw: Error: tests\/fixtures\/demo-pages\/counter\.ts has no region named "incremnt"/,
      ),
    )
  })

  it('fails on a ref to a region the file does not have', async () => {
    const page = defineComponent(
      () => () =>
        h(
          DemoShowcase,
          { title: 'Missing region', kind: 'composable', sources: [counterTs] },
          { default: () => h(DemoRef, { source: counterTs, region: 'incremnt' }, () => 'it') },
        ),
    )
    expect(await render(page, '/')).toContainEqual(
      expect.stringMatching(/^Warned: DemoRef points at the region "incremnt" of tests\/fixtures/),
    )
  })

  it('fails on a warning of Vue', async () => {
    // a showcase without its kind, a prop it needs, which only a page without types could leave out
    const showcase: Component = DemoShowcase
    const page = defineComponent(() => () => h(showcase, { title: 'Unkind', sources: [counterTs] }))
    expect(await render(page, '/')).toContainEqual(
      expect.stringMatching(/^Warned: Missing required prop: "kind"/),
    )
  })

  it('fails on a heading of the explanation without an id', async () => {
    const page = defineComponent(
      () => () =>
        h(
          DemoShowcase,
          { title: 'Unlinked', kind: 'component', sources: [counterTs] },
          {
            example: () => h('h2', 'A heading of the example'),
            default: () => [
              h('h2', { id: 'linked' }, 'Linked'),
              h('h3', 'Unlinked'),
              h('h2', 'Unlinked too'),
            ],
          },
        ),
    )
    expect(await render(page, '/')).toEqual([
      'A heading without an id: <h3>Unlinked</h3>',
      'A heading without an id: <h2>Unlinked too</h2>',
    ])
  })

  it('fails on an error the page throws', async () => {
    const page = defineComponent(() => () => {
      throw new TypeError('users is not iterable')
    })
    expect(await render(page, '/')).toEqual(['Threw: TypeError: users is not iterable'])
  })

  it('fails on an example that the stage stops', async () => {
    const example = defineComponent(() => () => {
      throw new TypeError('users is not iterable')
    })
    const page = defineComponent(
      () => () =>
        h(
          DemoShowcase,
          { title: 'Stopped', kind: 'component', sources: [counterTs] },
          { example: () => h(example) },
        ),
    )
    expect(await render(page, '/')).toContainEqual(
      'Logged an error: TypeError: users is not iterable',
    )
  })
})
