/**
 * The cookie that carries the scenario a reader chose under a demo's example, as `slow`: the
 * element writes it (app/composables/useDemoScenarioCookie.ts) and the server plays it out on the
 * demo's requests (server/middleware/demo-scenario.ts).
 */
export const DEMO_SCENARIO_COOKIE = 'demo-scenario'

/**
 * Where the demos' requests go. The server plays out the scenario on every route under it, and the
 * cookie goes with these requests only: never with a page, nor with its render on the server.
 */
export const DEMO_ROUTES = '/api/demos/'
