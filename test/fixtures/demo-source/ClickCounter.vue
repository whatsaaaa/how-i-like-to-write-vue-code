<script setup lang="ts">
const count = ref(0)
// #region increment
function increment() {
  count.value += 1
}
// #endregion
</script>

<template>
  <!-- #region button -->
  <button type="button" class="counter" @click="increment">
    {{ count }}
  </button>
  <!-- #endregion -->
</template>

<style scoped>
/* #region style */
.counter {
  font-variant-numeric: tabular-nums;
}

/* #endregion */
</style>
