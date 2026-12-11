<script lang="ts">
/** What the left half of a demo shows: the running example, or its code. */
export type DemoView = 'preview' | 'code'
</script>

<script setup lang="ts">
/** The switch between the running example and its code, a group named View. */
const view = defineModel<DemoView>({ required: true })

const options: readonly { value: DemoView; label: string }[] = [
  { value: 'preview', label: 'Preview' },
  { value: 'code', label: 'Code' },
]
</script>

<template>
  <DemoSegmented v-model="view" class="demo-view-switch" :options="options" aria-label="View" />
</template>
