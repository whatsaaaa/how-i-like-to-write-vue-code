import { beforeEach, describe, expect, it } from 'vitest'
import { useCart } from '~/demos/composables/useCart'
import type { Product } from '~/demos/smart-components/product'

const sneakers: Product = {
  id: 1,
  name: 'Sneakers',
  price: 25,
  stock: 12,
  image: '/demos/products/sneakers.svg',
}
const bottle: Product = {
  id: 3,
  name: 'Water bottle',
  price: 9,
  stock: 0,
  image: '/demos/products/bottle.svg',
}

// The composable demo's own test of the cart: one cart for every caller, no sold-out product, and
// Empty for all.
describe('useCart', () => {
  beforeEach(() => {
    // the cart is the app's, so it outlives a test: start each from an empty one
    useCart().empty()
  })

  it('is one cart for every caller', () => {
    const shelf = useCart()
    const summary = useCart()

    shelf.add(sneakers)
    shelf.add(sneakers)

    expect(summary.count.value).toBe(2)
    expect(summary.items.value).toEqual([1, 1])
  })

  it('does not add a sold-out product', () => {
    const { add, count } = useCart()

    add(bottle)

    expect(count.value).toBe(0)
  })

  it('is emptied for every caller at once', () => {
    const shelf = useCart()
    const summary = useCart()
    shelf.add(sneakers)

    summary.empty()

    expect(shelf.count.value).toBe(0)
  })
})
