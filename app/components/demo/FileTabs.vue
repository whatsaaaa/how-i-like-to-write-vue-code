<script setup lang="ts">
/**
 * The files of a demo as a row of tabs, as the design system's tabs spec draws them at sm: mono
 * labels over a line, the current one marked by a bar of the brand color. Only the current tab is
 * in the tab order. Left and Right move to the neighbouring tab and show it, from the last back to
 * the first; Home and End go to the ends.
 *
 * A row that does not fit scrolls inside itself and keeps every name whole. The current tab is
 * brought into the row without scrolling anything else.
 */
const props = defineProps<{
  /** The tabs' labels. */
  labels: readonly string[]
  /** The id each tab's id starts with: a tab's id is `${id}-${index}`. */
  id: string
  /** The id of the panel the tabs show. */
  panel: string
}>()

/** The index of the current tab. */
const current = defineModel<number>({ required: true })

const row = useTemplateRef('row')
const list = useTemplateRef('list')

/** A tab by its index. The list's own children: a ref in a v-for keeps no order after an update. */
const tabAt = (index: number) => list.value?.children[index] as HTMLElement | undefined

/** Scrolls the row, and only the row, so the current tab is whole in it. */
function reveal() {
  const scroller = row.value
  const tab = tabAt(current.value)
  if (!scroller || !tab) return
  const rowBox = scroller.getBoundingClientRect()
  const tabBox = tab.getBoundingClientRect()
  if (tabBox.left < rowBox.left) scroller.scrollLeft -= rowBox.left - tabBox.left
  else if (tabBox.right > rowBox.right) scroller.scrollLeft += tabBox.right - rowBox.right
}

watch(current, reveal, { flush: 'post' })

// A row that comes into view, or changes its width, shows its current tab again.
let observer: ResizeObserver | undefined
onMounted(() => {
  observer = new ResizeObserver(reveal)
  if (row.value) observer.observe(row.value)
})
onBeforeUnmount(() => observer?.disconnect())

const KEYS: Record<string, (index: number, count: number) => number> = {
  ArrowLeft: (index, count) => (index - 1 + count) % count,
  ArrowRight: (index, count) => (index + 1) % count,
  Home: () => 0,
  End: (_index, count) => count - 1,
}

function onKeydown(event: KeyboardEvent) {
  const move = KEYS[event.key]
  if (!move || event.altKey || event.ctrlKey || event.metaKey) return
  event.preventDefault()
  // the model reads the new index only once the parent has taken it
  const next = move(current.value, props.labels.length)
  current.value = next
  // The row is brought to the tab by reveal(), not by the focus, which would scroll the page too.
  tabAt(next)?.focus({ preventScroll: true })
}
</script>

<template>
  <div ref="row" class="demo-file-tabs">
    <div
      ref="list"
      class="demo-file-tabs__list"
      role="tablist"
      aria-label="Files"
      @keydown="onKeydown"
    >
      <button
        v-for="(label, index) in labels"
        :id="`${id}-${index}`"
        :key="index"
        type="button"
        class="demo-file-tabs__tab"
        role="tab"
        :aria-selected="index === current"
        :aria-controls="panel"
        :tabindex="index === current ? 0 : -1"
        @click="current = index"
      >
        {{ label }}
      </button>
    </div>
  </div>
</template>

<style scoped>
/* The row scrolls when its tabs do not fit. */
.demo-file-tabs {
  min-width: 0;
  overflow-x: auto;
  scrollbar-width: none;
}

/*
 * The tabs, over a line. The first one's label stands on the example's gutter, as the switch and
 * the code do: its box reaches into it by its own padding.
 */
.demo-file-tabs__list {
  display: flex;
  width: max-content;
  min-width: 100%;
  padding-inline-start: calc(var(--ws-space-16) - var(--ws-space-10));
  border-bottom: var(--ws-border-width-thin) solid var(--ws-color-border);
}

.demo-file-tabs__tab {
  position: relative;
  display: inline-flex;
  flex: none;
  align-items: center;
  height: var(--ws-control-height-sm);
  margin: 0;
  padding: 0 var(--ws-space-10);
  border: 0;
  border-radius: 0;
  background: transparent;
  color: var(--ws-color-text-secondary);
  font: var(--ws-text-label-sm);
  white-space: nowrap;
  cursor: pointer;
}

.demo-file-tabs__tab:hover,
.demo-file-tabs__tab[aria-selected='true'] {
  color: var(--ws-color-text);
}

.demo-file-tabs__tab[aria-selected='true'] {
  cursor: default;
}

/* the bar of the current tab, over the row's line */
.demo-file-tabs__tab[aria-selected='true']::after {
  position: absolute;
  inset: auto 0 calc(-1 * var(--ws-border-width-thin));
  height: var(--ws-border-width-medium);
  background: var(--ws-color-brand);
  content: '';
}

/* the ring is drawn inside the tab, so the row does not cut it off */
.demo-file-tabs__tab:focus-visible {
  border-radius: 0;
  outline-offset: calc(-1 * var(--ws-border-width-medium));
}

@media (prefers-reduced-motion: no-preference) {
  .demo-file-tabs__tab {
    transition: color var(--ws-motion-duration-fast) var(--ws-motion-easing-standard);
  }
}

/* A fill turns into the page's color in forced colors: the bar takes the selection's color. */
@media (forced-colors: active) {
  .demo-file-tabs__tab[aria-selected='true']::after {
    background: Highlight;
    forced-color-adjust: none;
  }
}
</style>
