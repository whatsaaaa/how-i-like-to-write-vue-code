<script setup lang="ts" generic="T extends string">
/**
 * A switch in a bar of the demo, as the view and the scenario are: the design system's segmented
 * control, a group of buttons with the chosen one pressed. Each button is a stop of the Tab key,
 * and Enter or Space presses it; there are no arrow keys, as the system says. The group is named
 * by its user, with `aria-label` or `aria-labelledby`.
 */
const value = defineModel<T>({ required: true })

defineProps<{
  /** The choices, in their order, each with its label. */
  options: readonly { value: T; label: string }[]
}>()
</script>

<template>
  <div class="ws-segmented demo-segmented" role="group">
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      :aria-pressed="value === option.value"
      @click="value = option.value"
    >
      {{ option.label }}
    </button>
  </div>
</template>

<style scoped>
.demo-segmented {
  flex: none;
}

/*
 * The design system draws the segmented control at the height of a control only, too tall for a
 * bar: in a bar it takes the small control's measures, from the same tier.
 */
.demo-segmented > button {
  min-height: var(--ws-control-height-sm);
  padding-inline: var(--ws-space-12);
  font: var(--ws-text-label-sm);

  /* a label of two words stays on one line */
  white-space: nowrap;
}
</style>
