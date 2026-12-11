<script setup lang="ts">
import type { DemoLayout } from '~/components/demo/Stage.vue'
import fieldExampleVue from '../../examples/FieldExample.vue?source'
import FieldExample from '../../examples/FieldExample.vue'

definePageMeta({ layout: 'demo' })

const route = useRoute()
/** How the example sits in its panel, as the address says: /fixtures/layout-center. */
const layout = computed(() => route.params.layout as DemoLayout)

useSeoMeta({ title: () => `A field, set ${layout.value}` })
</script>

<template>
  <DemoShowcase
    :title="`A field, set ${layout}`"
    kind="component"
    :layout="layout"
    :sources="[fieldExampleVue]"
  >
    <template #example>
      <FieldExample />
    </template>

    <template #lead
      >An example whose root is one input, set in its panel as the address says.</template
    >

    <p>The text under the example.</p>
  </DemoShowcase>
</template>
