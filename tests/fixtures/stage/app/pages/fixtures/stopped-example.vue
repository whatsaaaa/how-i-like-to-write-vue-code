<script setup lang="ts">
import breakingExampleVue from '../../examples/BreakingExample.vue?source'
import BreakingExample from '../../examples/BreakingExample.vue'

definePageMeta({ layout: 'demo' })

useSeoMeta({ title: 'An example that breaks' })
</script>

<template>
  <DemoShowcase title="An example that breaks" kind="component" :sources="[breakingExampleVue]">
    <template #example>
      <BreakingExample />
    </template>

    <template #lead>An example with a bug: it throws when its button is pressed.</template>

    <p>The text under the example.</p>
  </DemoShowcase>
</template>
