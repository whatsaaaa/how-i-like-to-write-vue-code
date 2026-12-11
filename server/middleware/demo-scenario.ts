import { createError, defineEventHandler, getCookie } from 'h3'
import { DEMO_SCENARIO_COOKIE } from '../../shared/utils/demo-scenario'

/** Where the demos' requests go: every route under it plays out the scenario a reader chose. */
const DEMO_ROUTES = '/api/demos/'

/** How long a Slow request waits before it is answered, in milliseconds. */
export const SLOW_DELAY = 2000

/**
 * Plays out the scenario a reader chose under a demo's example on the demo's requests, so a demo
 * shows its states without any code of its own for them. The scenario comes in the cookie the
 * demo's page writes while it shows:
 *
 * - `slow`: the request waits two seconds, then is answered as usual;
 * - `empty`: it finds nothing, an empty list, without asking the route;
 * - `fails`: it fails, with 503 Service Unavailable;
 * - any other, or none: it is answered as usual.
 *
 * Every other request is left alone.
 */
export default defineEventHandler(async (event) => {
  if (!event.path.startsWith(DEMO_ROUTES)) return

  switch (getCookie(event, DEMO_SCENARIO_COOKIE)) {
    case 'slow':
      await new Promise((resolve) => setTimeout(resolve, SLOW_DELAY))
      return
    case 'empty':
      return []
    case 'fails':
      throw createError({ statusCode: 503, statusMessage: 'Service Unavailable' })
  }
})
