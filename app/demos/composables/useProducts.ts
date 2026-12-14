import type { Product } from '../smart-components/product'

/** Below this many left, a product counts as running low. */
const LOW_STOCK = 3

/** The shelf: the products the server has, each with what its stock means. */
export function useProducts() {
  // #region fetch
  const { data: products, status, error, refresh } = useFetch<Product[]>('/api/demos/products')
  // #endregion fetch

  // #region decide
  const shelf = computed(() =>
    (products.value ?? []).map((product) => ({
      ...product,
      inStock: product.stock > 0,
      isLow: product.stock > 0 && product.stock < LOW_STOCK,
    })),
  )
  // #endregion decide

  // #region return
  return { shelf, status, error, refresh }
  // #endregion return
}
