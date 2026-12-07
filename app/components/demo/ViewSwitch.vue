<script lang="ts">
/** What the left half of a demo shows: the running example, or its code. */
export type DemoView = 'preview' | 'code'
</script>

<script setup lang="ts">
/**
 * The switch between the running example and its code: the design system's segmented control.
 * Each button is a stop of the Tab key, and Enter or Space presses it.
 */
const view = defineModel<DemoView>({ required: true })

const options: readonly { value: DemoView; label: string }[] = [
  { value: 'preview', label: 'Preview' },
  { value: 'code', label: 'Code' },
]
</script>

<template>
  <div class="ws-segmented demo-view-switch" role="group" aria-label="View">
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      :aria-pressed="view === option.value"
      @click="view = option.value"
    >
      {{ option.label }}
    </button>
  </div>
</template>

<style scoped>
.demo-view-switch {
  flex: none;
}

/*
 * The design system draws the segmented control at the height of a control only, too tall for a
 * bar: in a bar it takes the small control's measures, from the same tier.
 */
.demo-view-switch > button {
  min-height: var(--ws-control-height-sm);
  padding-inline: var(--ws-space-12);
  font: var(--ws-text-label-sm);
}
</style>
