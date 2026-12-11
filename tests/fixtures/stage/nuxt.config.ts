/**
 * The pages the browser tests open besides the app's own: demos whose example breaks, loads
 * slowly, runs in the browser only, loads late from a file of its own, or is one input set in each
 * layout, and a whole page in a frame. "pnpm test:browser" builds the app with this layer, and
 * only that build has them.
 */
export default defineNuxtConfig({})
