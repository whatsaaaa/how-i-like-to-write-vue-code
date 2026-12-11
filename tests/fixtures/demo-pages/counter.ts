// A file with one region, increment, for a page whose snippet names a region it does not have.
import { ref } from 'vue'

export function useCounter() {
  const count = ref(0)

  // #region increment
  function increment() {
    count.value++
  }
  // #endregion increment

  return { count, increment }
}
