/**
 * A page shown in a frame, as a demo of a whole page shows it, takes the theme of the page around
 * it and follows it without a reload: it asks that page for the reader's choice as it starts, and
 * that page sends it again whenever it changes. Nothing else changes it, not a message from another
 * window or another site, nor a switch in another tab. A page on its own listens to nothing.
 */
export default defineNuxtPlugin(() => {
  if (window.self === window.top) return
  const colorMode = useColorMode()
  window.addEventListener('message', ({ source, origin, data }) => {
    if (source !== window.parent || origin !== location.origin || !isColorModeMessage(data)) return
    colorMode.preference = data.preference
  })
  window.parent.postMessage(COLOR_MODE_ASK, location.origin)
})
