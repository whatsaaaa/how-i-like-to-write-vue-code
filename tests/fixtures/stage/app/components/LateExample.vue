<script setup lang="ts">
/**
 * An example in a file of its own that takes its time to start, as a heavy one that waits for its
 * data does: as `<LazyLateExample />` the browser fetches its file only once the page shows it, and
 * its setup waits `delay` milliseconds in the browser each time it starts.
 */
const props = withDefaults(defineProps<{ delay?: number }>(), { delay: 1000 })

if (import.meta.client) await new Promise((resolve) => setTimeout(resolve, props.delay))
</script>

<template>
  <p class="late-example">The late example has loaded.</p>
</template>

<style scoped>
.late-example {
  margin: 0;
}
</style>
