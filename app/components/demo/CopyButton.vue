<script setup lang="ts">
/**
 * Copies a file, whole. For two seconds it then reads "Copied", with the design system's tick, or
 * "Copy failed" when the clipboard refuses, and it says the same in words for assistive
 * technology through `status`.
 */
const props = defineProps<{
  /** The file to copy. */
  source: DemoSource
}>()

const emit = defineEmits<{
  /** What a reader who does not see the button should hear, as "Copied useUserSearch.ts". */
  status: [message: string]
}>()

/** How long the button tells what happened, in milliseconds. */
const SHOWN_FOR = 2000

const outcome = ref<'copied' | 'failed'>()
let timer: ReturnType<typeof setTimeout> | undefined

const label = computed(() =>
  outcome.value === 'copied' ? 'Copied' : outcome.value === 'failed' ? 'Copy failed' : 'Copy',
)

async function copy() {
  const { code, name } = props.source
  try {
    await navigator.clipboard.writeText(code)
    outcome.value = 'copied'
    emit('status', `Copied ${name}`)
  } catch {
    outcome.value = 'failed'
    emit('status', `Could not copy ${name}`)
  }
  clearTimeout(timer)
  timer = setTimeout(() => (outcome.value = undefined), SHOWN_FOR)
}

onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <UButton
    class="demo-copy-button"
    :label="label"
    color="neutral"
    variant="ghost"
    size="xs"
    :data-outcome="outcome"
    @click="copy"
  >
    <template v-if="outcome === 'copied'" #leading>
      <span class="demo-copy-button__tick" aria-hidden="true" />
    </template>
  </UButton>
</template>

<style scoped>
/* Its label ends on the gutter the code's right edge has: its box reaches into it. */
.demo-copy-button {
  flex: none;
  margin-inline-end: calc(-1 * (var(--ws-space-10) + var(--ws-control-border-width-rest)));
}

/* the ring is drawn inside the button, so the edge of the half does not cut it off */
.demo-copy-button:focus-visible {
  outline-offset: calc(-1 * var(--ws-border-width-medium));
}

.demo-copy-button__tick {
  flex: none;
  width: var(--ws-size-icon);
  height: var(--ws-size-icon);
  background: currentcolor;
  mask: var(--ws-icon-check) center / contain no-repeat;
}

/* A fill turns into the page's color in forced colors: the tick takes the button's text color. */
@media (forced-colors: active) {
  .demo-copy-button__tick {
    background: ButtonText;
  }
}
</style>
