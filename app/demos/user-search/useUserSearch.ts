import { computed, onScopeDispose, ref, shallowRef, watch } from 'vue'
import type { SearchStatus, User } from './user'
import { fetchUsers } from './users.api'

interface UseUserSearchOptions {
  /** How long to wait after the last keystroke, in milliseconds. */
  debounce?: number
}

/** Searches users as the term changes: debounced, with only the latest request kept. */
export function useUserSearch({ debounce = 250 }: UseUserSearchOptions = {}) {
  const term = ref('')
  const users = shallowRef<User[]>([])
  const status = ref<SearchStatus>('idle')

  let timer: ReturnType<typeof setTimeout> | undefined
  let request: AbortController | undefined

  async function search(value: string) {
    request?.abort()
    const current = new AbortController()
    request = current
    status.value = 'loading'

    try {
      users.value = await fetchUsers(value, current.signal)
      status.value = 'done'
    } catch {
      // A request that a newer one replaced did not fail: its answer is no longer wanted.
      if (current.signal.aborted) return
      users.value = []
      status.value = 'failed'
    }
  }

  function clear() {
    request?.abort()
    users.value = []
    status.value = 'idle'
  }

  watch(term, (value) => {
    clearTimeout(timer)
    const trimmed = value.trim()
    if (!trimmed) return clear()
    timer = setTimeout(() => search(trimmed), debounce)
  })

  onScopeDispose(() => {
    clearTimeout(timer)
    request?.abort()
  })

  const isEmpty = computed(() => status.value === 'done' && users.value.length === 0)

  /** Asks again for the term as it stands, after a failed request. */
  const retry = () => search(term.value.trim())

  return { term, users, status, isEmpty, retry }
}
