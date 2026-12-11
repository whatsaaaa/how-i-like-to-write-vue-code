<script setup lang="ts">
/** An example with a bug: it throws when its button is pressed. */
function run(): never {
  throw new TypeError('The example broke on purpose')
}
</script>

<template>
  <UButton label="Break the example" color="neutral" variant="outline" @click="run" />
</template>
