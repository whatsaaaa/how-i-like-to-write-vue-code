<script setup lang="ts">
import fetchingExampleVue from '../../examples/FetchingExample.vue?source'
import FetchingExample from '../../examples/FetchingExample.vue'

definePageMeta({ layout: 'demo' })

/** How the server answers the example: as the search demo's does. */
const scenarios = [
  { id: 'answers', label: 'Answers' },
  { id: 'slow', label: 'Slow' },
  { id: 'empty', label: 'Empty' },
  { id: 'fails', label: 'Fails' },
]

useSeoMeta({ title: 'An example that fetches as it starts' })
</script>

<template>
  <DemoShowcase
    title="An example that fetches as it starts"
    kind="request"
    :sources="[fetchingExampleVue]"
    :scenarios="scenarios"
  >
    <template #example>
      <FetchingExample />
    </template>

    <template #lead>An example that asks its server for users as it starts.</template>

    <p>The text under the example.</p>
  </DemoShowcase>
</template>
