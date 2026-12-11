<script setup lang="ts">
// the page's own file: the example's would bring the words it shows into the page's file
import lateExamplePageVue from './late-example.vue?source'

definePageMeta({ layout: 'demo' })

useSeoMeta({ title: 'An example that loads late' })
</script>

<template>
  <DemoShowcase title="An example that loads late" kind="component" :sources="[lateExamplePageVue]">
    <template #example>
      <ClientOnly>
        <LazyLateExample />
      </ClientOnly>
    </template>

    <template #lead>
      An example that runs in the browser only, from a file it loads once the page shows it.
    </template>

    <p>The text under the example.</p>
  </DemoShowcase>
</template>
