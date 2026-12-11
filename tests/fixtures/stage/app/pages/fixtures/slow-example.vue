<script setup lang="ts">
import slowExampleVue from '../../examples/SlowExample.vue?source'
import SlowExample from '../../examples/SlowExample.vue'

definePageMeta({ layout: 'demo' })

useSeoMeta({ title: 'An example that starts slowly' })
</script>

<template>
  <DemoShowcase title="An example that starts slowly" kind="component" :sources="[slowExampleVue]">
    <template #example>
      <SlowExample />
    </template>

    <template #lead>An example that waits a second before it starts.</template>

    <p>The text under the example.</p>
  </DemoShowcase>
</template>
