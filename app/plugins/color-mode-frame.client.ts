/**
 * A page shown in a frame, as a demo of a whole page shows it, takes the theme of the page around
 * it and follows it without a reload: it asks that page for the theme as it starts, and that page
 * sends it again whenever it changes. Nothing else changes it, not a message from another window or
 * another site, nor a switch in another tab. A page on its own listens to nothing.
 *
 * The page in the frame shows that theme without choosing it: it holds the theme the color mode
 * shows and leaves the reader's choice alone, so the color mode remembers nothing new. Setting the
 * choice would save it, over the one the reader last made in another tab.
 *
 * Its head script, frameColorModeScript, has shown that page's theme from the first paint already,
 * when that page could be read, and the app starts from it.
 */
export default defineNuxtPlugin(() => {
  if (window.self === window.top) return
  const colorMode = useColorMode()
  const found: unknown = Reflect.get(window, FRAME_THEME_GLOBAL)
  const theme = ref(isColorMode(found) ? found : undefined)

  /*
   * The theme the color mode shows, which it puts on <html>. Whatever sets it, the color mode itself
   * at every page or when the system switches, is undone at once, so what the color mode puts on
   * <html> once it runs its own watchers is always the theme held. Only the color mode may set the
   * value; it is set here as the color mode sets it.
   */
  watch(
    [theme, () => colorMode.value],
    ([held, shown]) => {
      if (held && shown !== held) (colorMode as { value: string }).value = held
    },
    { flush: 'sync', immediate: true },
  )

  window.addEventListener('message', ({ source, origin, data }) => {
    if (source !== window.parent || origin !== location.origin || !isColorModeMessage(data)) return
    theme.value = data.theme
  })
  window.parent.postMessage(COLOR_MODE_ASK, location.origin)
})
