<script setup lang="ts">
import userSearchVue from '../../examples/user-search/UserSearch.vue?source'
import userSearchPageVue from './user-search.vue?source'

definePageMeta({ layout: 'demo' })

useSeoMeta({ title: 'A whole page' })
</script>

<template>
  <DemoShowcase
    title="A whole page"
    kind="page"
    frame="/fixtures/user-search"
    :sources="[userSearchPageVue, userSearchVue]"
  >
    <template #lead>The search as you type as a page of its own, shown in a frame.</template>

    <p>The text under the page.</p>
  </DemoShowcase>
</template>
