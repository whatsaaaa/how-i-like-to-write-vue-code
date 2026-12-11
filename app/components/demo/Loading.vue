<script lang="ts">
/** How long an example may take to load before the stage says it is loading, in milliseconds. */
export const DEMO_LOADING_DELAY = 200
</script>

<script setup lang="ts">
/**
 * What the stage shows while its example is still loading: the design system's state, "Loading
 * example". It shows only once the example has taken longer than DEMO_LOADING_DELAY, so a fast
 * load shows nothing at all.
 */
const shown = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined

onMounted(() => {
  timer = setTimeout(() => (shown.value = true), DEMO_LOADING_DELAY)
})
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <p class="demo-loading">
    <span v-if="shown" class="ws-state">Loading example</span>
  </p>
</template>

<style scoped>
/* as tall as the words, so they are where it is placed */
.demo-loading {
  display: flex;
  margin: 0;
}
</style>
