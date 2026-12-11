import * as h3 from 'h3'
import { afterEach, describe, expect, it, vi } from 'vitest'
import demoScenario, { SLOW_DELAY } from '../server/middleware/demo-scenario'
import { DEMO_SCENARIO_COOKIE } from '../shared/utils/demo-scenario'

const marko = { id: 1, name: 'Marko Petrović' }

/** A demo's route and one that is not a demo's, each counting the requests it answers. */
const routes = {
  demo: vi.fn(() => [marko]),
  other: vi.fn(() => [marko]),
}

/** A server as Nitro sets it up: the middleware first, then the routes. */
const app = h3.createApp()
app.use(demoScenario)
app.use(
  h3
    .createRouter()
    .get('/api/demos/user-search', h3.defineEventHandler(routes.demo))
    .get('/api/users', h3.defineEventHandler(routes.other)),
)
const handle = h3.toWebHandler(app)

/** Asks the server for a path, with the scenario's cookie when one is given. */
function request(path: string, scenario?: string) {
  const headers = new Headers()
  if (scenario) headers.set('cookie', `theme=dark; ${DEMO_SCENARIO_COOKIE}=${scenario}`)
  return handle(new Request(new URL(path, 'http://localhost'), { headers }))
}

/** What the server answered: its status, and its body as JSON. */
async function answer(response: Response | Promise<Response>) {
  const { status, statusText } = await response
  return { status, statusText, body: await (await response).json() }
}

afterEach(() => {
  vi.useRealTimers()
  vi.clearAllMocks()
})

describe('the demo scenario middleware', () => {
  it('leaves a demo request without the cookie alone', async () => {
    expect(await answer(request('/api/demos/user-search?q=ma'))).toEqual({
      status: 200,
      statusText: '',
      body: [marko],
    })
    expect(routes.demo).toHaveBeenCalledOnce()
  })

  it('answers as usual for the first scenario, or one it does not know', async () => {
    for (const scenario of ['answers', 'unknown']) {
      const { status, body } = await answer(request('/api/demos/user-search?q=ma', scenario))
      expect({ status, body }, scenario).toEqual({ status: 200, body: [marko] })
    }
    expect(routes.demo).toHaveBeenCalledTimes(2)
  })

  it('makes a demo request wait two seconds with slow, then answers it as usual', async () => {
    vi.useFakeTimers()
    let settled = false
    const response = request('/api/demos/user-search?q=ma', 'slow')
    void response.then(() => (settled = true))

    await vi.advanceTimersByTimeAsync(SLOW_DELAY - 1)
    expect(settled).toBe(false)
    expect(routes.demo).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(1)
    expect(routes.demo).toHaveBeenCalledOnce()
    expect((await answer(response)).body).toEqual([marko])
    expect(SLOW_DELAY).toBe(2000)
  })

  it('makes a demo request find nothing with empty, without asking the route', async () => {
    const { status, body } = await answer(request('/api/demos/user-search?q=ma', 'empty'))
    expect({ status, body }).toEqual({ status: 200, body: [] })
    expect(routes.demo).not.toHaveBeenCalled()
  })

  it('makes a demo request fail with fails, with 503', async () => {
    const { status, statusText } = await answer(request('/api/demos/user-search?q=ma', 'fails'))
    expect({ status, statusText }).toEqual({ status: 503, statusText: 'Service Unavailable' })
    expect(routes.demo).not.toHaveBeenCalled()
  })

  it('leaves every request outside the demo routes alone, whatever the scenario', async () => {
    vi.useFakeTimers()
    for (const scenario of ['slow', 'empty', 'fails']) {
      const { status, body } = await answer(request('/api/users', scenario))
      expect({ status, body }, scenario).toEqual({ status: 200, body: [marko] })
    }
    expect(routes.other).toHaveBeenCalledTimes(3)
  })
})
