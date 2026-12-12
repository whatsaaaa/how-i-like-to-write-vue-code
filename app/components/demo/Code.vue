<script setup lang="ts">
/**
 * The code of a demo: a tab for each file, Copy at the end of their row, and the file shown under
 * them, with its path from the project's root over the code. One file has no tabs: its path is the
 * code's caption.
 *
 * The code is a part of the page held in the dark theme, as every code block of the design system
 * is, so it stays dark in both themes. It scrolls both ways, under the row of files, which stays.
 *
 * Lines of the file shown can be marked, as a part of the text that points at them asks: the mark
 * runs the code's whole width, and reveal() scrolls it into view and gives it the focus.
 */
const props = defineProps<{
  /** The files, in the order of their tabs. */
  sources: readonly DemoSource[]
  /** The lines of the file shown to mark. */
  mark?: DemoSourceLines
}>()

/** The index of the file shown. */
const file = defineModel<number>('file', { required: true })

const emit = defineEmits<{
  /** What a reader who does not see the change should hear, as "Copied useUserSearch.ts". */
  status: [message: string]
}>()

const id = useId()
const tabId = `${id}-tab`
const panelId = `${id}-panel`
const captionId = `${id}-caption`

const labels = computed(() => demoFileLabels(props.sources.map((source) => source.path)))
const source = computed(() => props.sources[file.value] ?? props.sources[0]!)
const hasTabs = computed(() => props.sources.length > 1)

// Shiki makes the code's <pre> a stop of the Tab key, as a block that scrolls on its own. Here the
// panel around it scrolls and takes the focus, with the path over the code, so the pre is not one.
const html = computed(() => {
  const code = source.value.html.replace(/^(<pre\b[^>]*?) tabindex="0"/, '$1')
  // the marked lines take the focus once they are pointed at, so the keyboard reaches them
  return props.mark
    ? demoMarkLines(code, props.mark, 'class="demo-code__mark" tabindex="-1"')
    : code
})

// Each file opens where it was left, within a visit; a file not shown before opens at its start.
const panel = useTemplateRef('panel')
const scrolled = new Map<number, { top: number; left: number }>()

watch(
  file,
  (_shown, left) => {
    if (panel.value)
      scrolled.set(left, { top: panel.value.scrollTop, left: panel.value.scrollLeft })
  },
  { flush: 'pre' },
)

watch(
  file,
  (shown) => {
    const { top, left } = scrolled.get(shown) ?? { top: 0, left: 0 }
    panel.value?.scrollTo({ top, left, behavior: 'instant' })
  },
  { flush: 'post' },
)

/**
 * Brings the marked lines into view and gives them the focus: in the middle of the panel if they
 * fit in it, else from their first line, and from the start of the lines; where they are in view
 * already, the code stays. With no lines marked, the file goes to its start and the panel takes
 * the focus. The page itself does not move.
 */
function reveal() {
  const scroller = panel.value
  if (!scroller) return
  const marked = scroller.querySelector<HTMLElement>('.demo-code__mark')
  if (!marked) {
    scroller.scrollTo({ top: 0, left: 0, behavior: 'instant' })
    scroller.focus({ preventScroll: true })
    return
  }

  const view = scroller.getBoundingClientRect()
  const box = marked.getBoundingClientRect()
  const top = box.top - view.top - scroller.clientTop + scroller.scrollTop
  const room = scroller.clientHeight
  const inView = box.top >= view.top && box.bottom <= view.top + room
  let scrollTop = scroller.scrollTop
  if (box.height > room) scrollTop = top
  else if (!inView) scrollTop = top - (room - box.height) / 2

  scroller.scrollTo({ top: scrollTop, left: 0, behavior: 'instant' })
  marked.focus({ preventScroll: true })
}

defineExpose({ reveal })
</script>

<template>
  <div class="demo-code" data-theme="dark">
    <div class="demo-code__files">
      <DemoFileTabs v-if="hasTabs" :id="tabId" v-model="file" :labels="labels" :panel="panelId" />
      <p v-else :id="captionId" class="demo-code__caption">{{ source.path }}</p>

      <div class="demo-code__actions">
        <DemoCopyButton :key="source.path" :source="source" @status="emit('status', $event)" />
      </div>
    </div>

    <!-- The panel scrolls, so the keyboard can reach it, and scroll it. -->
    <div
      :id="panelId"
      ref="panel"
      class="demo-code__file"
      :role="hasTabs ? 'tabpanel' : 'region'"
      :aria-labelledby="hasTabs ? `${tabId}-${file}` : captionId"
      tabindex="0"
    >
      <p v-if="hasTabs" class="demo-code__path">{{ source.path }}</p>
      <!-- eslint-disable-next-line vue/no-v-html -- highlighted at build time, from the project's own files -->
      <div class="demo-code__code" v-html="html" />
    </div>
  </div>
</template>

<style scoped>
.demo-code {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  min-width: 0;
  min-height: 0;
  background: var(--ws-code-bg);
  color: var(--ws-code-text);
  color-scheme: dark;
}

/* The row of the files, Copy at its end behind a rule. Both run over one line. */
.demo-code__files {
  display: flex;
  min-width: 0;
  background: var(--ws-code-header-bg);
}

.demo-code__files > :first-child {
  flex: 1 1 auto;
}

/* One file's path stands where the tabs would, as the code's caption, and wraps rather than hide. */
.demo-code__caption {
  display: flex;
  align-items: center;
  min-width: 0;
  min-height: var(--ws-control-height-sm);
  margin: 0;
  padding-inline: var(--ws-space-16);
  border-bottom: var(--ws-border-width-thin) solid var(--ws-color-border);
  color: var(--ws-color-text);
  font: var(--ws-text-label-sm);
  overflow-wrap: anywhere;
}

.demo-code__actions {
  display: flex;
  flex: none;
  align-items: center;
  padding-inline: var(--ws-space-12) var(--ws-space-16);
  border-bottom: var(--ws-border-width-thin) solid var(--ws-color-border);
  border-inline-start: var(--ws-border-width-thin) solid var(--ws-color-border);
}

/* The file scrolls both ways. Code that reaches its end does not pass the wheel on to the page. */
.demo-code__file {
  min-width: 0;
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
}

/* the ring is drawn inside the panel, so no edge of the half cuts it off */
.demo-code__file:focus-visible {
  border-radius: 0;
  outline-offset: calc(-1 * var(--ws-border-width-medium));
}

/*
 * Where the file lives, over its code. It stays at the left edge while a long line is scrolled to,
 * and scrolls away with the first lines.
 */
.demo-code__path {
  position: sticky;
  left: 0;
  width: fit-content;
  max-width: 100%;
  margin: 0;
  padding: var(--ws-space-12) var(--ws-space-16) 0;
  color: var(--ws-color-text-secondary);
  font: var(--ws-text-caption);
  overflow-wrap: anywhere;
}

/* A long line is not wrapped: wrapped code loses its shape. The code's first character stands on the gutter. */
.demo-code__code :deep(pre) {
  box-sizing: border-box;
  width: max-content;
  min-width: 100%;
  margin: 0;
  padding: var(--ws-space-16);
  border: 0;
  border-radius: 0;
  font: var(--ws-text-code);
  font-variant-ligatures: none;
  tab-size: 2;
}

.demo-code__path + .demo-code__code :deep(pre) {
  padding-block-start: var(--ws-space-12);
}

.demo-code__code :deep(code) {
  font: inherit;
}

/*
 * Marked lines, from edge to edge of the code however far it scrolls sideways: the mark reaches
 * into the code's padding on both sides and is as wide as its longest line.
 */
.demo-code__code :deep(.demo-code__mark) {
  display: block;
  margin-inline: calc(-1 * var(--ws-space-16));
  padding-inline: var(--ws-space-16);
  background: var(--ws-code-line-highlight);
  color: inherit;
}

/* the ring is drawn inside the mark, which runs to the panel's edges */
.demo-code__code :deep(.demo-code__mark:focus-visible) {
  border-radius: 0;
  outline-offset: calc(-1 * var(--ws-border-width-medium));
}

.demo-code__file ::selection {
  background: var(--ws-code-selection);
  color: var(--ws-code-text);
}
</style>
