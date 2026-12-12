<script lang="ts">
/**
 * How the example sits in its panel: at the top and centered sideways, which keeps an example that
 * grows from jumping; in the middle, for one that never changes its height; or filling the panel.
 */
export type DemoLayout = 'top' | 'center' | 'fill'
</script>

<script setup lang="ts">
/**
 * The panel the running example stands in, which keeps the rest of the demo working whatever the
 * example does:
 *
 * - while the example is still loading, an async component or a client-only one, it says so, but
 *   only once the load has taken longer than 200 ms;
 * - when the example throws, it stops it and says so, with the error's message and a way to start
 *   it again, and the error goes no further: the code and the explanation stay usable;
 * - reset() starts the example again from nothing.
 *
 * With `frame` it shows a whole page, the route at that address, in a frame that fills the panel.
 * The page in it takes the theme of the page around it, and follows it, without remembering it.
 */
withDefaults(
  defineProps<{
    layout?: DemoLayout
    /** The address of a page to show in a frame, in place of the example. */
    frame?: string
    /** The name of the frame, for assistive technology. */
    title?: string
  }>(),
  { layout: 'top', frame: undefined, title: undefined },
)

const emit = defineEmits<{
  /** "Reset example" was pressed in the stopped example. */
  reset: []
}>()

defineSlots<{
  /** The running example. */
  default: () => unknown
}>()

/** Counts the starts of the example: a new one mounts a new example, or loads the frame again. */
const run = ref(0)

/** What the example threw, once it has stopped. */
const stopped = shallowRef<{ message: string }>()

onErrorCaptured((error) => {
  // String() reads an error as its name and its message: "TypeError: users is not iterable"
  stopped.value = { message: String(error) }
  // the error goes no further, so the console is where its stack is still found
  console.error(error)
  return false
})

/*
 * Whether the example is still loading: from its start until it first renders, which ends it for
 * as long as it is mounted, whatever it shows later. While it loads, the stage says so, once the
 * stylesheet's delay has passed. An async example loads while it is not in the page yet, and a
 * client-only one while it is there with nothing rendered. Until the stage has looked at the
 * example the server rendered, this is undefined: the app is not running yet, and the stylesheet
 * tells by the example's shape.
 */
const nuxtApp = useNuxtApp()
const loading = ref<boolean | undefined>(
  import.meta.client && !nuxtApp.isHydrating ? true : undefined,
)
const example = useTemplateRef('example')

/**
 * Whether an example has rendered: it shows words, or any element but the lone empty span or div
 * a client-only one stands in with until it has loaded. A comment, as Vue leaves in place of what
 * is not there yet, is nothing.
 */
function hasRendered(element: Element) {
  if (element.textContent?.trim()) return true
  const only = element.firstElementChild
  if (!only) return false
  return element.childElementCount > 1 || only.childElementCount > 0 || !only.matches('span, div')
}

watch(example, (element, _, onCleanup) => {
  if (!element) return
  loading.value = !hasRendered(element)
  if (!loading.value) return
  const observer = new MutationObserver((records, self) => {
    if (!hasRendered(element)) return
    loading.value = false
    self.disconnect()
  })
  observer.observe(element, { childList: true, characterData: true, subtree: true })
  onCleanup(() => observer.disconnect())
})

/*
 * The page in the frame takes the theme shown here, light or dark, and follows it: the stage sends
 * it once it is in the page, again whenever it changes, and whenever the page in the frame asks, as
 * it does once it starts listening. It sends the theme, not the reader's choice, which only this
 * page remembers: the page in the frame shows it without remembering it.
 */
const colorMode = useColorMode()
const framedPage = useTemplateRef('framedPage')

function sendColorMode() {
  if (!isColorMode(colorMode.value)) return
  framedPage.value?.contentWindow?.postMessage(colorModeMessage(colorMode.value), location.origin)
}

watch([framedPage, () => colorMode.value], sendColorMode)

function answer({ source, origin, data }: MessageEvent) {
  const asked = data === COLOR_MODE_ASK && origin === location.origin
  if (asked && source === framedPage.value?.contentWindow) sendColorMode()
}

onMounted(() => window.addEventListener('message', answer))
onBeforeUnmount(() => window.removeEventListener('message', answer))

/** Starts the example again from nothing, or loads the page in the frame again. */
function reset() {
  stopped.value = undefined
  loading.value = true
  run.value += 1
}

defineExpose({ reset })
</script>

<template>
  <div class="demo-stage" :data-layout="frame ? 'fill' : layout">
    <iframe
      v-if="frame"
      ref="framedPage"
      :key="run"
      class="demo-stage__frame"
      :src="frame"
      :title="title"
    />

    <div v-else-if="stopped" class="demo-stage__stopped">
      <aside class="ws-callout ws-callout--danger" role="alert">
        <p class="ws-callout__title">The example stopped</p>
        <p>It threw an error while it was running. The code and the text are still here.</p>
        <p>
          <code class="demo-stage__message">{{ stopped.message }}</code>
        </p>
        <UButton
          class="demo-stage__restart"
          label="Reset example"
          color="neutral"
          variant="outline"
          size="sm"
          @click="emit('reset')"
        />
      </aside>
    </div>

    <template v-else>
      <Suspense :key="run">
        <div ref="example" class="demo-stage__example">
          <slot />
        </div>
      </Suspense>
      <p
        v-if="loading !== false"
        class="demo-stage__loading"
        :class="{ 'demo-stage__loading--known': loading }"
      >
        <span class="ws-state">Loading example</span>
      </p>
    </template>
  </div>
</template>

<style scoped>
/* The panel of the running example. An example taller than its room scrolls inside it. */
.demo-stage {
  --demo-stage-padding: var(--ws-space-32) var(--ws-space-16);

  display: grid;
  grid-template-columns: minmax(0, 1fr);
  min-width: 0;
  min-height: 0;
  overflow: auto;
}

/* What the panel shows takes all of it: the example, or what stands in for it. */
.demo-stage > * {
  grid-area: 1 / 1;
}

.demo-stage__example,
.demo-stage__stopped {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  place-items: start center;
  padding: var(--demo-stage-padding);
}

.demo-stage[data-layout='center'] > .demo-stage__example {
  align-items: safe center;
}

.demo-stage[data-layout='fill'] > .demo-stage__example {
  place-items: stretch stretch;
  padding: 0;
}

/* ---- a whole page, in a frame of its own */

.demo-stage__frame {
  display: block;
  place-self: stretch stretch;
  width: 100%;
  height: 100%;
  border: 0;
}

/* ---- the example stopped: as wide as an example is, and at its top */

.demo-stage__stopped > .ws-callout {
  width: 100%;
  max-width: 26rem;
  margin: 0;
}

.demo-stage__message {
  font: var(--ws-text-label-sm);
  overflow-wrap: anywhere;
}

.demo-stage__restart {
  margin-top: var(--ws-space-10);
}

/* ---- the example still loading, in the middle of the panel */

/* as tall as the words, so they are where it is placed */
.demo-stage__loading {
  display: flex;
  place-self: center;
  margin: 0;
  visibility: hidden;
}

/*
 * It shows once the example has been loading for 200 ms, so a fast load shows nothing. Before the
 * stage knows, the example's shape tells: the server's placeholder of a client-only example is
 * nothing, or an empty span (<ClientOnly>) or div (a .client component) alone. An example whose
 * root is another empty element, such as an input, has rendered.
 */
.demo-stage__example:is(:empty, :has(> :is(span, div):only-child:empty)) ~ .demo-stage__loading,
.demo-stage__loading--known {
  animation: demo-stage-loading 0s 200ms forwards;
}

@keyframes demo-stage-loading {
  to {
    visibility: visible;
  }
}

@media (width < 64rem) {
  .demo-stage {
    --demo-stage-padding: var(--ws-space-24) var(--ws-space-16);
  }
}
</style>
