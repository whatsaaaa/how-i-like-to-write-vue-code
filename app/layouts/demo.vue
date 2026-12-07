<script setup lang="ts">
/**
 * The page around a demo: it gives the demo the whole window. On a wide screen the page does not
 * scroll, and each half of the demo scrolls on its own; below 64rem the page scrolls.
 */
defineSlots<{
  /** The demo's page. */
  default: () => unknown
}>()
</script>

<template>
  <main class="demo-layout">
    <slot />
  </main>
</template>

<style scoped>
/* The surface a demo is drawn on, as the design system's window is. */
.demo-layout {
  min-height: 100dvh;
  background: var(--ws-color-surface);
}

@media (width >= 64rem) {
  .demo-layout {
    display: grid;
    grid-template-rows: minmax(0, 1fr);
    grid-template-columns: minmax(0, 1fr);
    height: 100dvh;
  }
}
</style>
