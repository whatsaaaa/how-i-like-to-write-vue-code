<script setup lang="ts">
import { warn } from 'vue'

/**
 * Words of the explanation that point at the code they talk about, a button inside the text:
 *
 *   <DemoRef :source="useUserSearchTs" region="watch">the watcher</DemoRef>
 *
 * Pressing it switches the showcase's left half to Code, opens the file, scrolls the code to the
 * region and marks its lines. Without a region it opens the file at its start and marks nothing.
 * It points at a region by its name, so it cannot point at the wrong lines after the file changes.
 *
 * The focus goes to the marked lines, or to the code of a file without a region, so a reader on a
 * keyboard or with a screen reader is taken to what the words point at, as a reader who looks is.
 * Below 64rem the page scrolls the code into view.
 *
 * The mark stays while its file shows. Another ref takes it away, as do another file and the
 * running example: a mark the reader has moved on from would point at nothing they asked for.
 *
 * A file that is not one of the showcase's, or a region the file does not have, is a mistake of
 * the page: Vue warns of it as the page renders, which fails the test that renders every demo page,
 * and pressing the ref does nothing.
 */
const props = defineProps<{
  /** The file, as its `?source` import gives it: one of the showcase's `sources`. */
  source: DemoSource
  /** The region of the file, as its `#region` marker names it. Without it, the whole file. */
  region?: string
}>()

defineSlots<{
  /** The words that point at the code. */
  default: () => unknown
}>()

const showcase = useDemoShowcase()
const problem = computed(() => demoShowcaseProblem(showcase, props.source, props.region))

watch(
  problem,
  (message) => {
    if (message) warn(`DemoRef ${message}`)
  },
  { immediate: true },
)

function press() {
  if (!showcase || problem.value) return
  void showcase.show(props.source, props.region)
}
</script>

<template>
  <button type="button" class="demo-ref" :aria-describedby="showcase?.hint" @click="press">
    <slot />
  </button>
</template>

<style scoped>
/*
 * A control in the running text, drawn as the text's links are: words in the interactive color
 * over a line. A browser lays a button out as one box, which does not break across lines as a
 * link does: its words move to the next line together, so a ref is a few words, the name of what
 * it points at.
 */
.demo-ref {
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  color: var(--ws-color-interactive);
  font: inherit;
  letter-spacing: inherit;
  text-align: inherit;
  text-decoration: underline;
  text-decoration-thickness: var(--ws-border-width-thin);
  text-underline-offset: 0.2em;
  cursor: pointer;
}

.demo-ref:hover {
  text-decoration-thickness: var(--ws-border-width-medium);
}

/* inline code in it takes its color, as in a link */
.demo-ref :slotted(code) {
  color: inherit;
}
</style>
