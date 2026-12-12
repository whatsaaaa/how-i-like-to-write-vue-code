import routes from '#build/routes'
import type { RouteRecordRaw } from 'vue-router'

/*
 * Loads the app before a file's tests start, as a browser loads it before a reader clicks: the
 * app's root component, which the first mountSuspended imports, and every page, which the first
 * visit to it imports. Loaded on demand, they would be loaded in the first test that needs them,
 * and on a busy machine Vite's first transform of them takes longer than a test is given. It runs
 * after Nuxt's own setup file, which throws away every module loaded before it.
 */

/** A route's pages, its own and those of the routes in it. */
const pages = (route: RouteRecordRaw): unknown[] => [
  route.component,
  ...(route.children ?? []).flatMap(pages),
]

await Promise.all([
  import('#build/root-component.mjs'),
  ...(routes as RouteRecordRaw[])
    .flatMap(pages)
    .map((page) => (typeof page === 'function' ? page() : page)),
])
