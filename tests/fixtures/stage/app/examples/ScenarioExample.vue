<script setup lang="ts">
/** An example that says which scenario it is handed. */
defineProps<{
  scenario: string | undefined
}>()
</script>

<template>
  <p class="scenario-example">Scenario: {{ scenario ?? 'none' }}</p>
</template>
