<script setup lang="ts">
/**
 * An example whose root is one input, with nothing in it: a field its parent can bind with
 * v-model. The server renders it whole.
 */
const name = defineModel<string>({ default: '' })
</script>

<template>
  <input v-model="name" type="text" aria-label="Name" />
</template>
