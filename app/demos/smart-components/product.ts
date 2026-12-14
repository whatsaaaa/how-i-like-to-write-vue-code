/** A product on the shelf, as the server sends it and the app reads it. */
export interface Product {
  id: number
  name: string
  price: number
  /** How many are left. Zero means sold out. */
  stock: number
  /** Where the photo is served from. */
  image: string
}
