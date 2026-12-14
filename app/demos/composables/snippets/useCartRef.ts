import type { Product } from '../../smart-components/product'

// The version to avoid: a ref inside the function is made again on every call, so each caller
// gets a cart of its own and the summary never sees what the shelf adds.
export function useCart() {
  const items = ref<number[]>([])

  function add(product: Product) {
    if (product.stock > 0) items.value.push(product.id)
  }

  const count = computed(() => items.value.length)

  function empty() {
    items.value = []
  }

  return { items: readonly(items), count, add, empty }
}
