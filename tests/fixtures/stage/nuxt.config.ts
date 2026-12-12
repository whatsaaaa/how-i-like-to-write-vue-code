/**
 * The pages the browser tests open besides the app's own: demos whose example breaks, loads
 * slowly, runs in the browser only, loads late from a file of its own, or is one input set in each
 * layout, a whole page in a frame, an explanation with a callout of each kind and a snippet wider
 * than the text, an explanation long enough for an outline, more scenarios than fit a phone, and
 * an example that asks its server for data as it starts. "pnpm test:browser" builds the app with
 * this layer, and only that build has them.
 */
export default defineNuxtConfig({})
