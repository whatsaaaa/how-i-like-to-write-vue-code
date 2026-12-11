<script setup lang="ts">
/**
 * An example that takes its time to start, as one that waits for its data does: its setup waits
 * `delay` milliseconds in the browser. The server renders it at once.
 */
const props = withDefaults(defineProps<{ delay?: number }>(), { delay: 1000 })

if (import.meta.client) await new Promise((resolve) => setTimeout(resolve, props.delay))
</script>

<template>
  <p class="slow-example">The slow example has started.</p>
</template>

<style scoped>
.slow-example {
  margin: 0;
}
</style>
