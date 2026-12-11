/**
 * Keeps the scenario a reader chose under a demo's example in the cookie the server reads, so the
 * demo's requests answer as the scenario says and the demo's own code needs nothing for it.
 *
 * Nothing is remembered: the cookie is there only while the demo is in a page the reader sees. It
 * goes when the demo leaves the page, when the page is left or loaded again, and while its tab is
 * in the background, and it comes back with the page. So a fresh load, another page or another tab
 * is never answered as a scenario chosen here.
 *
 * @param scenario The id of the scenario chosen, or undefined for a demo with none, which leaves
 *   the cookie alone.
 */
export function useDemoScenarioCookie(scenario: MaybeRefOrGetter<string | undefined>) {
  const attributes = 'Path=/; SameSite=Strict'
  let written = false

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

  watch(() => toValue(scenario), write)

  onMounted(() => {
    write()
    document.addEventListener('visibilitychange', write)
    // a page kept for Back and Forward comes back with its scenario
    window.addEventListener('pageshow', write)
    window.addEventListener('pagehide', clear)
  })

  onBeforeUnmount(() => {
    document.removeEventListener('visibilitychange', write)
    window.removeEventListener('pageshow', write)
    window.removeEventListener('pagehide', clear)
    clear()
  })
}
