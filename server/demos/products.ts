import type { Product } from '../../app/demos/smart-components/product'

/** The products on the shelf: a fixed list, so every visit shows the same four. */
export const products: readonly Product[] = [
  { id: 1, name: 'Sneakers', price: 25, stock: 12, image: '/demos/products/sneakers.svg' },
  { id: 2, name: 'Backpack', price: 40, stock: 2, image: '/demos/products/backpack.svg' },
  { id: 3, name: 'Water bottle', price: 9, stock: 0, image: '/demos/products/bottle.svg' },
  { id: 4, name: 'Cap', price: 15, stock: 30, image: '/demos/products/cap.svg' },
]
