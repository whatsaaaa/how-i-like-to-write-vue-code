/**
 * Keeps the scenario a reader chose under a demo's example in the cookie the server reads, so the
 * demo's requests answer as the scenario says and the demo's own code needs nothing for it.
 *
 * The cookie goes with the demos' requests only, under DEMO_ROUTES: a page, and its render on the
 * server, never has it. Nothing is remembered: the cookie is there only while the demo is in a page
 * the reader sees. It goes as soon as the reader leaves for another page in the app, before that
 * page starts its requests; when the page is left or loaded again; and while its tab is in the
 * background, and it comes back with the page. So a fresh load or another page is never answered
 * as a scenario chosen here. Two windows that both show a demo share the one cookie: the scenario
 * chosen last goes for both.
 *
 * @param scenario The id of the scenario chosen, or undefined for a demo with none, which leaves
 *   the cookie alone.
 */
export function useDemoScenarioCookie(scenario: MaybeRefOrGetter<string | undefined>) {
  const attributes = `Path=${DEMO_ROUTES}; SameSite=Strict`
  const router = useRouter()
  let written = false
  let stopLeaving: (() => void) | undefined

  function clear() {
    if (!written) return
    // a date long past takes a cookie away in every browser
    document.cookie = `${DEMO_SCENARIO_COOKIE}=; ${attributes}; Expires=${new Date(0).toUTCString()}`
    written = false
  }

  function write() {
    const id = toValue(scenario)
    if (id === undefined || document.visibilityState !== 'visible') return clear()
    document.cookie = `${DEMO_SCENARIO_COOKIE}=${encodeURIComponent(id)}; ${attributes}`
    written = true
  }

  const stopWatching = watch(() => toValue(scenario), write)

  /** Takes the cookie away for good, as the demo leaves the page. */
  function stop() {
    stopWatching()
    stopLeaving?.()
    document.removeEventListener('visibilitychange', write)
    window.removeEventListener('pageshow', write)
    window.removeEventListener('pagehide', clear)
    clear()
  }

  onMounted(() => {
    write()
    document.addEventListener('visibilitychange', write)
    // a page kept for Back and Forward comes back with its scenario
    window.addEventListener('pageshow', write)
    window.addEventListener('pagehide', clear)
    stopLeaving = router.afterEach((to, from, failure) => {
      if (!failure && to.path !== from.path) stop()
    })
  })

  onBeforeUnmount(stop)
}
