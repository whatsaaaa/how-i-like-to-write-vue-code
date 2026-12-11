/**
 * The theme follows a switch made in another page of the site, without a reload: the color mode
 * remembers the choice in the local storage, and the browser tells every other page of the site
 * when it changes. A demo of a whole page shows it in a frame, and the page in the frame takes the
 * theme the reader switches in the page around it this way.
 */
export default defineNuxtPlugin(() => {
  const colorMode = useColorMode()
  window.addEventListener('storage', ({ key, newValue, storageArea }) => {
    if (storageArea !== localStorage) return
    // a key of null: the whole storage was cleared, the choice too
    if (key === null || key === COLOR_MODE_STORAGE_KEY) colorMode.preference = newValue ?? 'system'
  })
})
