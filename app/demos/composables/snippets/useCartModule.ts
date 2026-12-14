import type { Product } from '../../smart-components/product'

// The version to avoid: a ref at the top of the module is made once, so every caller shares it,
// the server's callers too, and the server keeps the module between requests.
const items = ref<number[]>([])

export function useCart() {
  function add(product: Product) {
    if (product.stock > 0) items.value.push(product.id)
  }

  const count = computed(() => items.value.length)

  function empty() {
    items.value = []
  }

  return { items: readonly(items), count, add, empty }
}
