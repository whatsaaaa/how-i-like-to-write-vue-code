import type { Product } from '../smart-components/product'

/** The cart: the ids of what was added, one cart for the whole app. */
export function useCart() {
  // #region state
  const items = useState<number[]>('cart', () => [])
  // #endregion state

  // #region add
  /** Adds a product, unless it is sold out. */
  function add(product: Product) {
    if (product.stock > 0) items.value.push(product.id)
  }
  // #endregion add

  const count = computed(() => items.value.length)

  /** Takes everything out of the cart. */
  function empty() {
    items.value = []
  }

  // #region return
  return { items: readonly(items), count, add, empty }
  // #endregion return
}
