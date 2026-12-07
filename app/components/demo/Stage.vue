<script lang="ts">
/**
 * How the example sits in its panel: at the top and centered sideways, which keeps an example that
 * grows from jumping; in the middle, for one that never changes its height; or filling the panel.
 */
export type DemoLayout = 'top' | 'center' | 'fill'
</script>

<script setup lang="ts">
withDefaults(defineProps<{ layout?: DemoLayout }>(), { layout: 'top' })

defineSlots<{
  /** The running example. */
  default: () => unknown
}>()
</script>

<template>
  <div class="demo-stage" :data-layout="layout">
    <slot />
  </div>
</template>

<style scoped>
/* The panel of the running example. An example taller than its room scrolls inside it. */
.demo-stage {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  place-items: start center;
  min-width: 0;
  min-height: 0;
  padding: var(--ws-space-32) var(--ws-space-16);
  overflow: auto;
}

.demo-stage[data-layout='center'] {
  align-items: safe center;
}

.demo-stage[data-layout='fill'] {
  place-items: stretch stretch;
  padding: 0;
}

@media (width < 64rem) {
  .demo-stage:not([data-layout='fill']) {
    padding-block: var(--ws-space-24);
  }
}
</style>
