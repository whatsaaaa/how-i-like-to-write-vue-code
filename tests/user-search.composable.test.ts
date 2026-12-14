import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick } from 'vue'
import type { User } from './fixtures/stage/app/examples/user-search/user'
import { useUserSearch } from './fixtures/stage/app/examples/user-search/useUserSearch'
import { fetchUsers } from './fixtures/stage/app/examples/user-search/users.api'

vi.mock('./fixtures/stage/app/examples/user-search/users.api', () => ({ fetchUsers: vi.fn() }))

const marko: User = { id: 1, name: 'Marko Petrović', city: 'Belgrade', country: 'Serbia' }
const ana: User = { id: 5, name: 'Ana Marković', city: 'Belgrade', country: 'Serbia' }

/** A request that answers when the test says so, and fails as fetch does when it is aborted. */
function pending() {
  let answer!: (users: User[]) => void
  let fail!: (error: Error) => void
  const promise = new Promise<User[]>((resolve, reject) => {
    answer = resolve
    fail = reject
  })
  return { promise, answer, fail }
}

/** The composable in a scope of its own, as a component's setup would run it. */
function setup() {
  const scope = effectScope()
  const search = scope.run(() => useUserSearch())!
  return { ...search, stop: () => scope.stop() }
}

/** Types a term and lets the debounce run out. */
async function type(term: { value: string }, value: string) {
  term.value = value
  await nextTick()
  vi.advanceTimersByTime(250)
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.mocked(fetchUsers).mockReset()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('useUserSearch', () => {
  it('asks once, after the last keystroke, with the trimmed term', async () => {
    vi.mocked(fetchUsers).mockResolvedValue([marko, ana])
    const { term, users, status, isEmpty } = setup()

    term.value = 'm'
    await nextTick()
    vi.advanceTimersByTime(100)
    term.value = ' ma '
    await nextTick()
    vi.advanceTimersByTime(249)
    expect(fetchUsers).not.toHaveBeenCalled()

    vi.advanceTimersByTime(1)
    expect(fetchUsers).toHaveBeenCalledOnce()
    expect(vi.mocked(fetchUsers).mock.calls[0]?.[0]).toBe('ma')
    expect(status.value).toBe('loading')

    await vi.waitFor(() => expect(status.value).toBe('done'))
    expect(users.value).toEqual([marko, ana])
    expect(isEmpty.value).toBe(false)
  })

  it('keeps only the answer to the latest search', async () => {
    const first = pending()
    const second = pending()
    vi.mocked(fetchUsers).mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)
    const { term, users, status } = setup()

    await type(term, 'ma')
    const firstSignal = vi.mocked(fetchUsers).mock.calls[0]?.[1]
    await type(term, 'mar')
    expect(firstSignal?.aborted).toBe(true)

    second.answer([marko])
    first.fail(new Error('aborted'))
    await vi.waitFor(() => expect(status.value).toBe('done'))
    expect(users.value).toEqual([marko])
  })

  it('drops the answer to the term before as soon as the term changes', async () => {
    vi.mocked(fetchUsers).mockResolvedValueOnce([]).mockReturnValueOnce(pending().promise)
    const { term, users, status, isEmpty } = setup()

    await type(term, 'max')
    await vi.waitFor(() => expect(status.value).toBe('done'))
    expect(isEmpty.value).toBe(true)

    // "ma" finds Marko and Ana: nobody may say it matches no one while its search waits
    term.value = 'ma'
    await nextTick()
    expect(fetchUsers).toHaveBeenCalledOnce()
    expect(isEmpty.value).toBe(false)
    expect(status.value).toBe('loading')
    expect(users.value).toEqual([])
  })

  it('drops the request on its way as soon as the term changes', async () => {
    // answers after 100 ms, and fails at once when it is aborted, as fetch does
    vi.mocked(fetchUsers).mockImplementationOnce(
      (_term, signal) =>
        new Promise((resolve, reject) => {
          const timer = setTimeout(() => resolve([marko, ana]), 100)
          signal?.addEventListener('abort', () => {
            clearTimeout(timer)
            reject(signal.reason)
          })
        }),
    )
    const { term, users, status } = setup()

    await type(term, 'ma')
    term.value = 'maz'
    await nextTick()
    expect(vi.mocked(fetchUsers).mock.calls[0]?.[1]?.aborted).toBe(true)

    // the answer for "ma" was due before the search for "maz" starts
    await vi.advanceTimersByTimeAsync(100)
    expect(status.value).toBe('loading')
    expect(users.value).toEqual([])
  })

  it('says nobody matches when the answer is empty', async () => {
    vi.mocked(fetchUsers).mockResolvedValue([])
    const { term, status, isEmpty } = setup()

    await type(term, 'zz')
    await vi.waitFor(() => expect(status.value).toBe('done'))
    expect(isEmpty.value).toBe(true)
  })

  it('clears an empty field without asking', async () => {
    vi.mocked(fetchUsers).mockResolvedValue([marko])
    const { term, users, status } = setup()

    await type(term, 'ma')
    await vi.waitFor(() => expect(status.value).toBe('done'))
    await type(term, '   ')

    expect(fetchUsers).toHaveBeenCalledOnce()
    expect(users.value).toEqual([])
    expect(status.value).toBe('idle')
  })

  it('fails, and asks again on retry', async () => {
    vi.mocked(fetchUsers).mockRejectedValueOnce(new Error('503')).mockResolvedValueOnce([ana])
    const { term, users, status, retry } = setup()

    await type(term, 'ana')
    await vi.waitFor(() => expect(status.value).toBe('failed'))
    expect(users.value).toEqual([])

    void retry()
    await vi.waitFor(() => expect(status.value).toBe('done'))
    expect(users.value).toEqual([ana])
  })

  it('stops its request with its scope', async () => {
    vi.mocked(fetchUsers).mockReturnValue(pending().promise)
    const { term, stop } = setup()

    await type(term, 'ma')
    const signal = vi.mocked(fetchUsers).mock.calls[0]?.[1]
    expect(signal?.aborted).toBe(false)

    // the term stays as it is: a new term would abort the request too, and hide a scope that does not
    stop()
    expect(signal?.aborted).toBe(true)
  })

  it('stops its timer with its scope', async () => {
    vi.mocked(fetchUsers).mockReturnValue(pending().promise)
    const { term, stop } = setup()

    term.value = 'ma'
    await nextTick()
    stop()
    vi.advanceTimersByTime(250)

    expect(fetchUsers).not.toHaveBeenCalled()
  })
})
