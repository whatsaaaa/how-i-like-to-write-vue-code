/**
 * A page shown in a frame, as a demo of a whole page shows it, takes the theme of the page around
 * it and follows it without a reload: it asks that page for the theme as it starts, and that page
 * sends it again whenever it changes. Nothing else changes it, not a message from another window or
 * another site, nor a switch in another tab. A page on its own listens to nothing.
 *
 * The page in the frame shows that theme without choosing it: it forces it, as a page that sets
 * `colorMode` in its meta does, so the reader's choice stays as it is and nothing is remembered.
 * Setting the preference would save it, over the choice the reader last made in another tab.
 */
export default defineNuxtPlugin(() => {
  if (window.self === window.top) return
  const colorMode = useColorMode()
  let theme: ColorMode | undefined

  function show() {
    if (!theme) return
    colorMode.forced = true
    // the value the color mode shows, which it puts on <html>; only it may set it, but forced, it
    // is ours to set, as the color mode does for a page that forces one
    ;(colorMode as { value: string }).value = theme
  }

  window.addEventListener('message', ({ source, origin, data }) => {
    if (source !== window.parent || origin !== location.origin || !isColorModeMessage(data)) return
    theme = data.theme
    show()
  })
  // the color mode takes the reader's choice again at every page, before this sets it back
  useRouter().afterEach(show)
  window.parent.postMessage(COLOR_MODE_ASK, location.origin)
})
