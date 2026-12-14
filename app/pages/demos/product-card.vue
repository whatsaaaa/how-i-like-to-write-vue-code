<script setup lang="ts">
import ProductCardVue from '~/demos/dumb-components/ProductCard.vue?source';

definePageMeta({ layout: 'demo' })

useSeoMeta({
  title: 'Dumb components',
  description: 'Dumb components'
})
</script>

<template>
  <DemoShowcase
    title="Dumb component"
    kind="component"
    :sources="[ProductCardVue]"
  >
    <template #example>
    </template>

    <template #lead>
      Lead
    </template>
  </DemoShowcase>
</template>
