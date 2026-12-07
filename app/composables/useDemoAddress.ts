import { parseQuery, type LocationQuery } from 'vue-router'
import type { DemoView } from '~/components/demo/ViewSwitch.vue'

/** A value of a query, or the first of a repeated one. */
const single = (value: LocationQuery[string] | undefined) =>
  (Array.isArray(value) ? value[0] : value) ?? undefined

/**
 * What a demo's left half shows, kept in the page's address so a link opens what its sender saw:
 * `?view=code&file=UserSearch.vue`. The running example writes nothing, and an unknown file opens
 * the first one. The address is written in place, without a step in the history, so Back leaves
 * the page; its hash stays the text's, for its headings.
 *
 * The file shown last stays chosen while the example shows, so the code opens on it again.
 *
 * @param files The names of the files, as their tabs show them.
 */
export function useDemoAddress(files: MaybeRefOrGetter<readonly string[]>) {
  const route = useRoute()
  const router = useRouter()
  const nuxtApp = useNuxtApp()

  const view = ref<DemoView>('preview')
  const file = ref(0)

  function read(query: LocationQuery) {
    view.value = single(query.view) === 'code' ? 'code' : 'preview'
    if (view.value === 'code')
      file.value = Math.max(0, toValue(files).indexOf(single(query.file) ?? ''))
  }

  /** Writes the view and the file into the address, keeping the rest of its query and its hash. */
  function write() {
    const query: LocationQuery = parseQuery(location.search)
    if (view.value === 'code')
      Object.assign(query, { view: 'code', file: toValue(files)[file.value] })
    else {
      delete query.view
      delete query.file
    }

    const { fullPath, href } = router.resolve({ path: route.path, query, hash: location.hash })
    if (href === location.pathname + location.search + location.hash) return
    // In place of router.replace(): a route with a hash would scroll to its heading again. The
    // router's record of the entry follows, so the router keeps this address when it moves on.
    history.replaceState({ ...history.state, current: fullPath }, '', href)
  }

  // A page generated ahead of time was rendered without its query: the query is applied once the
  // page has hydrated, so a link to the code shows the example for a moment first.
  const deferred =
    import.meta.client && nuxtApp.isHydrating && Boolean(nuxtApp.payload.prerenderedAt)
  if (!deferred) read(route.query)

  onMounted(() => {
    if (deferred) read(parseQuery(location.search))
    if (view.value === 'code') write()
    watch([view, file], write)
    // a link of the page to another view or file of it
    watch(() => route.query, read)
  })

  return { view, file }
}
