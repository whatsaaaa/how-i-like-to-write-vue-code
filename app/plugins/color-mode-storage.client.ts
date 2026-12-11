/**
 * A page shown in a frame follows a theme switch made in the page around it, without a reload: the
 * color mode remembers the choice in the local storage, and the browser tells every other page of
 * the site when it changes. A demo of a whole page shows it in a frame this way. A page on its own
 * keeps its theme: a switch in another tab of the site leaves it as it is.
 */
export default defineNuxtPlugin(() => {
  if (window.self === window.top) return
  const colorMode = useColorMode()
  window.addEventListener('storage', ({ key, newValue, storageArea }) => {
    if (storageArea !== localStorage) return
    // a key of null: the whole storage was cleared, the choice too
    if (key === null || key === COLOR_MODE_STORAGE_KEY) colorMode.preference = newValue ?? 'system'
  })
})
