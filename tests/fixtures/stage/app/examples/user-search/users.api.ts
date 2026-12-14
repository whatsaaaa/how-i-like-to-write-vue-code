import type { User } from './user'

/**
 * Asks the server for the users whose name or city matches the term.
 * The signal lets the caller drop a request it no longer waits for.
 */
export function fetchUsers(term: string, signal?: AbortSignal): Promise<User[]> {
  return $fetch<User[]>('/api/demos/user-search', {
    query: { q: term },
    signal,
  })
}
