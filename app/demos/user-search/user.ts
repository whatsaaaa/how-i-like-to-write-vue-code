/** A person the search can find. */
export interface User {
  id: number
  name: string
  city: string
  country: string
}

/** Where a search stands, from the first keystroke to its answer. */
export type SearchStatus = 'idle' | 'loading' | 'done' | 'failed'
