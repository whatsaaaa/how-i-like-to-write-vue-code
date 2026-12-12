<script lang="ts">
/** What a demo is about, shown as the tag in the bar of its text. */
export type DemoKind = 'component' | 'page' | 'composable' | 'store' | 'request'
</script>

<script setup lang="ts">
import type { DemoOutlineSection } from '~/utils/demoOutline'
import type { DemoScenario } from './ScenarioBar.vue'
import type { DemoLayout } from './Stage.vue'

/**
 * The page of a demo. On a wide screen it is two equal halves: the running example on the left,
 * or its code, as the switch in its bar chooses, and on the right the title, the lead and the
 * explanation, which scroll on their own under a bar that stays. Below 64rem it is one column: the
 * title, the example, then the text.
 *
 * While the example shows, the end of its bar has Reset, which starts the example again from
 * nothing, as reset() does. A demo of a whole page shows the page in a frame, with a link to open
 * it alone before Reset.
 *
 * Words of the explanation can point at the code: a DemoRef, or the caption of a DemoSnippet of one
 * of the files, shows that file in the Code view with the region it names marked.
 *
 * A demo with `scenarios` has a bar at the foot of its example where the reader picks how the
 * demo's server answers, as Slow or Fails, to call up each state of the example. The demo opens on
 * the first, Reset keeps the one chosen, and the example is handed it as its slot's `scenario`.
 *
 * A long text, of six sections or more, has an outline: a button in the bar of the text that
 * opens a list of its headings and takes the text to the one chosen. In one column, where the bar is
 * a plain line over the example that holds no control, the text has none.
 *
 * On a wide screen it fills the height the page gives it; with none it grows and the page scrolls.
 */
const props = withDefaults(
  defineProps<{
    /** The title of the page, its h1. */
    title: string
    kind: DemoKind
    /** The files the example runs, as `?source` imports give them, in the order of their tabs. */
    sources: readonly [DemoSource, ...DemoSource[]]
    /** The path in the bar of the text. By default the segments of the route. */
    path?: readonly string[]
    layout?: DemoLayout
    /**
     * For a whole page: the address of its route, shown in a frame that fills the panel, in place
     * of the example.
     */
    frame?: string
    /** The ways the demo's server can answer, the first chosen at the start. None: no bar. */
    scenarios?: readonly DemoScenario[]
  }>(),
  { path: undefined, layout: 'top', frame: undefined, scenarios: undefined },
)

/** The id of the scenario chosen. Unbound, or not one of `scenarios`, it is the first. */
const chosen = defineModel<string>('scenario')

defineSlots<{
  /**
   * The running example. A demo with a frame has none. It is handed the id of the scenario chosen,
   * or undefined in a demo with no scenarios.
   */
  example?: (props: { scenario: string | undefined }) => unknown
  /** The paragraph under the title. */
  lead?: () => unknown
  /** The explanation, as plain HTML: it is set in the design system's prose styles. */
  default?: () => unknown
}>()

const route = useRoute()
const segments = computed(
  () => props.path ?? route.path.split('/').filter(Boolean).map(decodeURIComponent),
)

const id = useId()

const scenario = computed({
  get: () =>
    props.scenarios?.find((option) => option.id === chosen.value)?.id ?? props.scenarios?.[0]?.id,
  set: (value) => {
    chosen.value = value
  },
})

useDemoScenarioCookie(scenario)

const { view, file } = useDemoAddress(() =>
  demoFileLabels(props.sources.map((source) => source.path)),
)

/** What the polite status region says: a change not everyone can see, as "Copied user.ts". */
const status = ref('')
async function say(message: string) {
  // emptied first, so a message said twice in a row still changes the region and is said again
  status.value = ''
  await nextTick()
  status.value = message
}

const stage = useTemplateRef('stage')
const resetButton = useTemplateRef('resetButton')

/** Starts the example again from nothing, or loads the page in the frame again. */
function reset() {
  stage.value?.reset()
  void say('Example reset')
}

/** Reset from the stopped example, whose button goes with it: the focus goes to the bar's Reset. */
function resetStopped() {
  reset()
  const button: HTMLElement | undefined = resetButton.value?.$el
  button?.focus()
}

const stageSection = useTemplateRef('stageSection')
const code = useTemplateRef('code')

/**
 * The region marked in the code, by its file's path and its name, so it follows an edit of the
 * file. It goes once the reader shows another file or the example.
 */
const marked = ref<{ path: string; region: string }>()
const markedLines = computed(() => {
  const source = props.sources[file.value]
  if (!marked.value || view.value !== 'code' || source?.path !== marked.value.path) return
  const region = demoSourceRegion(source, marked.value.region)
  return typeof region === 'string' ? undefined : region.lines
})

watch([view, file], () => {
  if (marked.value && !markedLines.value) marked.value = undefined
})

provideDemoShowcase({
  sources: () => props.sources,
  hint: `${id}-ref-hint`,
  async show(source, region) {
    const index = props.sources.findIndex(({ path }) => path === source.path)
    if (index === -1) return
    view.value = 'code'
    file.value = index
    marked.value = region === undefined ? undefined : { path: source.path, region }
    await nextTick()
    code.value?.reveal()
    // Below 64rem the page scrolls, and the code may be out of view; above, nothing moves.
    stageSection.value?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
  },
})

defineExpose({ reset })

/**
 * How many sections, h2s, a text has before it is long enough to need an outline: with five or
 * fewer, scrolling finds a heading as fast.
 */
const OUTLINE_FROM = 6

/**
 * Whether the page has its two halves, from 64rem. In one column the bar of the text is a plain
 * line over the example that holds no control, so the outline, with a list that is open, goes.
 */
const twoHalves = shallowRef(false)
const updateTwoHalves = (query: { matches: boolean }) => {
  twoHalves.value = query.matches
}
let twoHalvesQuery: MediaQueryList | undefined
onMounted(() => {
  twoHalvesQuery = matchMedia('(width >= 64rem)')
  updateTwoHalves(twoHalvesQuery)
  twoHalvesQuery.addEventListener('change', updateTwoHalves)
})
onBeforeUnmount(() => twoHalvesQuery?.removeEventListener('change', updateTwoHalves))

/**
 * The outline of the text, read from it once it is in the page: its headings are in the page's
 * template, so they are there with it.
 */
const body = useTemplateRef<HTMLElement>('body')
const outline = shallowRef<DemoOutlineSection[]>([])
const hasOutline = computed(() => twoHalves.value && outline.value.length >= OUTLINE_FROM)

watch(
  body,
  (element) => {
    outline.value = element ? readDemoOutline(element) : []
  },
  { flush: 'post' },
)

const barEdge = useTemplateRef<HTMLElement>('barEdge')
</script>

<template>
  <article class="demo-showcase" :aria-labelledby="`${id}-title`">
    <section ref="stageSection" class="demo-showcase__stage" aria-label="Example and its code">
      <div class="demo-showcase__bar">
        <DemoViewSwitch v-model="view" />
        <!-- Only the actions come and go, at the far end, so nothing else in the bar moves. -->
        <div v-if="view === 'preview'" class="demo-showcase__actions">
          <DemoAction v-if="frame" label="Open" :to="frame" />
          <DemoAction ref="resetButton" label="Reset" @click="reset" />
        </div>
      </div>
      <!-- The panel that does not show stays in the page: the example keeps its state. -->
      <div class="demo-showcase__preview" :hidden="view !== 'preview'">
        <DemoStage ref="stage" :layout="layout" :frame="frame" :title="title" @reset="resetStopped">
          <slot name="example" :scenario="scenario" />
        </DemoStage>
        <DemoScenarioBar
          v-if="scenarios && scenario !== undefined"
          v-model="scenario"
          class="demo-showcase__bar demo-showcase__bar--foot"
          :scenarios="scenarios"
        />
      </div>
      <DemoCode
        ref="code"
        v-model:file="file"
        :sources="sources"
        :mark="markedLines"
        :hidden="view !== 'code'"
        @status="say"
      />
      <p class="ws-visually-hidden" role="status">{{ status }}</p>
      <!-- what the parts of the text that point at code do, said after their words -->
      <p :id="`${id}-ref-hint`" hidden>Shows it in the example's code</p>
    </section>

    <!-- The half scrolls on its own, so the keyboard can reach it. -->
    <div class="demo-showcase__text" role="region" aria-label="Explanation" tabindex="0">
      <div class="demo-showcase__bar demo-showcase__bar--text">
        <p class="ws-crumb demo-showcase__path">
          <span v-for="(segment, index) in segments" :key="index">{{ segment }}</span>
        </p>
        <div class="demo-showcase__end">
          <DemoOutline v-if="hasOutline" :outline="outline" :anchor="barEdge ?? undefined" />
          <UBadge class="demo-showcase__kind" :label="kind" color="neutral" variant="outline" />
        </div>
        <!-- the text's edges at the foot of the bar, which the outline's list hangs from -->
        <span ref="barEdge" class="demo-showcase__edge" aria-hidden="true" />
      </div>

      <header class="demo-showcase__head ws-prose">
        <h1 :id="`${id}-title`">{{ title }}</h1>
        <p v-if="$slots.lead"><slot name="lead" /></p>
      </header>

      <div v-if="$slots.default" ref="body" class="demo-showcase__body ws-prose">
        <slot />
      </div>
    </div>
  </article>
</template>

<style scoped>
.demo-showcase {
  /* the bars of both halves, as tall as the design system's tab bar */
  --demo-showcase-bar: var(--ws-size-tab-bar);

  /* the edge the view switch stands on, as the first file's name and the code do */
  --demo-showcase-gutter: var(--ws-space-16);

  /* the edge the path, the title and the text stand on */
  --demo-showcase-text-gutter: var(--ws-space-48);

  /* how tall the example's panel, or its code's, is where the page scrolls, below 64rem */
  --demo-showcase-stage-height: clamp(20rem, 60svh, 32rem);

  display: grid;
  grid-template-rows: minmax(0, 1fr);
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  min-height: 0;
}

/*
 * The head of a half. Its content is centered in its whole height: a padding as thick as its rule
 * stands across from the rule, so what is in it lands on whole pixels.
 */
.demo-showcase__bar {
  display: flex;
  align-items: center;
  gap: var(--ws-space-12);
  height: var(--demo-showcase-bar);
  padding-block-start: var(--ws-border-width-thin);
  padding-inline: var(--demo-showcase-gutter);
  border-bottom: var(--ws-border-width-thin) solid var(--ws-color-border);
  background: var(--ws-color-surface);
}

/* The foot of the example: its rule is over it, and the padding that stands across from it under. */
.demo-showcase__bar--foot {
  padding-block: 0 var(--ws-border-width-thin);
  border-top: var(--ws-border-width-thin) solid var(--ws-color-border);
  border-bottom: 0;
}

/* ---- the left half: the running example, or its code */

.demo-showcase__actions {
  display: flex;
  align-items: center;
  margin-inline-start: auto;
}

.demo-showcase__stage {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  min-width: 0;
  min-height: 0;
  border-inline-end: var(--ws-border-width-thin) solid var(--ws-color-border);
}

/* The example over its scenarios, which take their room from it and not from the page. */
.demo-showcase__preview {
  display: grid;
  grid-template-rows: minmax(0, 1fr) auto;
  grid-template-columns: minmax(0, 1fr);
  min-width: 0;
  min-height: 0;
}

/* ---- the right half: the explanation */

.demo-showcase__text {
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  container: demo-showcase-text / inline-size;
}

/* the ring of a half that scrolls is drawn inside it, so no edge cuts it off */
.demo-showcase__text:focus-visible {
  border-radius: 0;
  outline-offset: calc(-1 * var(--ws-border-width-medium));
}

.demo-showcase__bar--text,
.demo-showcase__head,
.demo-showcase__body {
  /*
   * The text is never wider than the system's measure: on a very wide screen what is left goes to
   * the end of the line. The bar's tag ends where the text does.
   */
  --demo-showcase-text-end: max(
    var(--demo-showcase-text-gutter),
    100cqi - var(--ws-size-content) - var(--demo-showcase-text-gutter)
  );

  padding-inline: var(--demo-showcase-text-gutter) var(--demo-showcase-text-end);
}

/* The path of the page stays in view while its text scrolls under it. */
.demo-showcase__bar--text {
  position: sticky;
  z-index: 1;
  top: 0;
}

/* The design system's crumb, at the size of the bar's labels, so the two halves share a baseline. */
.demo-showcase__path {
  min-width: 0;
  overflow: hidden;
  font: var(--ws-text-label-sm);
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* The end of the bar: the outline's button, where the text has one, and the tag. */
.demo-showcase__end {
  display: flex;
  flex: none;
  align-items: center;
  gap: var(--ws-space-12);
  margin-inline-start: auto;
}

/* The foot of the bar between the text's edges, the line the outline's list hangs from. */
.demo-showcase__edge {
  position: absolute;
  inset-inline: var(--demo-showcase-text-gutter) var(--demo-showcase-text-end);
  bottom: calc(-1 * var(--ws-border-width-thin));
  height: 0;
}

.demo-showcase__head {
  padding-block: var(--ws-space-40) 0;
}

.demo-showcase__body {
  padding-block: var(--ws-space-32) var(--ws-space-64);
}

/* A half is never as wide as the page the system sets full-size headings on. */
.demo-showcase__head h1 {
  font: var(--ws-text-h1-compact);
  letter-spacing: var(--ws-text-h1-compact-letter-spacing);
}

/*
 * A heading a link lands on stands under the pinned bar, its words 24 px under the bar's rule: a
 * section's own rule lies on the bar's, and a sub-section, which has none, keeps the same room.
 */
.demo-showcase__body :deep(h2) {
  font: var(--ws-text-h2-compact);
  letter-spacing: var(--ws-text-h2-compact-letter-spacing);
  scroll-margin-top: calc(var(--demo-showcase-bar) - var(--ws-border-width-thin));
}

.demo-showcase__body :deep(:is(h3, h4)) {
  scroll-margin-top: calc(var(--demo-showcase-bar) + var(--ws-space-24));
}

/*
 * A section the outline focuses lies with its rule on the bar's, which would hide the top of the
 * system's ring: its ring is drawn inside it at the top, under its rule, and as the system draws
 * it on the other sides, clear of its words. Its rule stays straight.
 */
.demo-showcase__body :deep(h2:focus-visible) {
  border-radius: 0;
  outline: none;
}

.demo-showcase__body :deep(h2:focus-visible)::after {
  position: absolute;
  inset: var(--ws-border-width-medium) -3px -3px;
  border-radius: var(--ws-radius-sm);
  outline: var(--ws-border-width-medium) solid var(--ws-color-interactive);
  content: '';
  pointer-events: none;
}

@container demo-showcase-text (width < 36rem) {
  .demo-showcase__bar--text,
  .demo-showcase__head,
  .demo-showcase__body {
    --demo-showcase-text-gutter: var(--ws-space-32);
  }
}

/* ---- below 64rem: one column, and the page scrolls. The title, the example, then the text. */

@media (width < 64rem) {
  .demo-showcase {
    grid-template-rows: none;
    grid-template-columns: minmax(0, 1fr);
  }

  /* The half's parts take their places in the column. Its head holds no control, so the order of focus is still the order on screen. */
  .demo-showcase__text {
    display: contents;
  }

  .demo-showcase__bar--text,
  .demo-showcase__head,
  .demo-showcase__body {
    --demo-showcase-text-gutter: var(--ws-space-16);
    --demo-showcase-text-end: var(--demo-showcase-text-gutter);

    /* the text is never wider than the system's measure, and the tag and the lead end where it does */
    max-width: calc(var(--ws-size-content) + 2 * var(--demo-showcase-text-gutter));
  }

  /* the path is a plain line here, and whole: it wraps beside the tag */
  .demo-showcase__bar--text {
    position: static;
    order: 1;
    align-items: baseline;
    height: auto;
    padding-block: var(--ws-space-20) 0;
    border-bottom: 0;
  }

  .demo-showcase__path {
    white-space: normal;
  }

  /* the line over the example has no outline, so nothing hangs from the bar's foot */
  .demo-showcase__edge {
    display: none;
  }

  .demo-showcase__head {
    order: 2;
    padding-block: var(--ws-space-12) var(--ws-space-24);
  }

  .demo-showcase__stage {
    grid-template-rows: auto var(--demo-showcase-stage-height);
    order: 3;
    border-block: var(--ws-border-width-thin) solid var(--ws-color-border);
    border-inline-end: 0;
  }

  .demo-showcase__body {
    order: 4;
    padding-block: var(--ws-space-32) var(--ws-space-48);
  }

  /*
   * A section that opens the text has the example's edge over it already. Without a rule of its
   * own, a link lands it as it lands a sub-section.
   */
  .demo-showcase__body > :deep(h2:first-child) {
    padding-top: 0;
    border-top: 0;
    scroll-margin-top: calc(var(--demo-showcase-bar) + var(--ws-space-24));
  }

  .demo-showcase__body > :deep(h2:first-child)::before {
    top: 0;
  }
}
</style>
