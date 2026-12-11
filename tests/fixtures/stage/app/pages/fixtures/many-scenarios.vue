<script setup lang="ts">
import scenarioExampleVue from '../../examples/ScenarioExample.vue?source'
import ScenarioExample from '../../examples/ScenarioExample.vue'

definePageMeta({ layout: 'demo' })

/** More scenarios than a phone has room for in one row. */
const scenarios = [
  { id: 'answers', label: 'Answers' },
  { id: 'slow', label: 'Slow' },
  { id: 'empty', label: 'Empty' },
  { id: 'fails', label: 'Fails' },
  { id: 'offline', label: 'Offline' },
  { id: 'unauthorized', label: 'Unauthorized' },
  { id: 'rate-limited', label: 'Rate limited' },
]

useSeoMeta({ title: 'Many scenarios' })
</script>

<template>
  <DemoShowcase
    title="Many scenarios"
    kind="request"
    :sources="[scenarioExampleVue]"
    :scenarios="scenarios"
  >
    <template #example="{ scenario }">
      <ScenarioExample :scenario="scenario" />
    </template>

    <template #lead>An example handed the scenario chosen, out of more than fit a phone.</template>

    <p>
      The text under the example, and another demo:
      <NuxtLink to="/fixtures/fetching-example">An example that fetches as it starts</NuxtLink>.
    </p>
  </DemoShowcase>
</template>
