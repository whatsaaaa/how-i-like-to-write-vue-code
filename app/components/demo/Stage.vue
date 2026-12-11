<script lang="ts">
/**
 * How the example sits in its panel: at the top and centered sideways, which keeps an example that
 * grows from jumping; in the middle, for one that never changes its height; or filling the panel.
 */
export type DemoLayout = 'top' | 'center' | 'fill'
</script>

<script setup lang="ts">
import { DEMO_LOADING_DELAY } from './Loading.vue'

/**
 * The panel the running example stands in, which keeps the rest of the demo working whatever the
 * example does:
 *
 * - while the example is still loading, an async component or a client-only one, it says so, but
 *   only once the load has taken longer than DEMO_LOADING_DELAY;
 * - when the example throws, it stops it and says so, with the error's message and a way to start
 *   it again, and the error goes no further: the code and the explanation stay usable;
 * - reset() starts the example again from nothing.
 *
 * With `frame` it shows a whole page, the route at that address, in a frame that fills the panel.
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
 * Whether the example has rendered nothing yet, no element and no words, as a client-only one has
 * not until it has loaded: the stage then says it is loading, once the delay has passed, and the
 * stylesheet times it. The stage looks at the example once it is in the page, and again whenever
 * it changes. Until it has looked at the one the server rendered, this is undefined, and the
 * stylesheet tells by the example's shape, as the app is not running yet.
 */
const nuxtApp = useNuxtApp()
const empty = ref<boolean | undefined>(
  import.meta.client && !nuxtApp.isHydrating ? false : undefined,
)
const example = useTemplateRef('example')

watch(example, (element, _, onCleanup) => {
  if (!element) return
  const look = () => (empty.value = !element.childElementCount && !element.textContent?.trim())
  const observer = new MutationObserver(look)
  observer.observe(element, { childList: true, characterData: true, subtree: true })
  // once what is in it has mounted too: a client-only example only then renders what it holds
  void nextTick(look)
  onCleanup(() => observer.disconnect())
})

const waitingDelay = `${DEMO_LOADING_DELAY}ms`

/** Starts the example again from nothing, or loads the page in the frame again. */
function reset() {
  stopped.value = undefined
  // the browser starts it this time, and the stage looks at it once it is in the page
  empty.value = false
  run.value += 1
}

defineExpose({ reset })
</script>

<template>
  <div class="demo-stage" :data-layout="frame ? 'fill' : layout">
    <iframe v-if="frame" :key="run" class="demo-stage__frame" :src="frame" :title="title" />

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
        <template #fallback>
          <DemoLoading class="demo-stage__loading" />
        </template>
      </Suspense>
      <p
        v-if="empty !== false"
        class="demo-stage__waiting"
        :class="{ 'demo-stage__waiting--empty': empty }"
        :style="{ animationDelay: waitingDelay }"
        aria-hidden="true"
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

.demo-stage__loading,
.demo-stage__waiting {
  place-self: center;
}

.demo-stage__waiting {
  display: flex;
  margin: 0;
  visibility: hidden;
}

/*
 * It shows once the stage has seen the example render nothing. Before that, the example's shape
 * tells: the server's placeholder of a client-only example is nothing, or an empty span
 * (<ClientOnly>) or div (a .client component) alone. An example whose root is another empty
 * element, such as an input, has rendered.
 */
.demo-stage__example:is(:empty, :has(> :is(span, div):only-child:empty)) ~ .demo-stage__waiting,
.demo-stage__waiting--empty {
  /* after the delay the element's own style gives */
  animation: demo-stage-waiting 0s forwards;
}

@keyframes demo-stage-waiting {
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
