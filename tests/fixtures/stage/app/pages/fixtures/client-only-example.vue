<script setup lang="ts">
import userSearchVue from '../../examples/user-search/UserSearch.vue?source'
import UserSearch from '../../examples/user-search/UserSearch.vue'

definePageMeta({ layout: 'demo' })

useSeoMeta({ title: 'An example in the browser only' })
</script>

<template>
  <DemoShowcase title="An example in the browser only" kind="component" :sources="[userSearchVue]">
    <template #example>
      <ClientOnly>
        <UserSearch />
      </ClientOnly>
    </template>

    <template #lead>The search as you type, which the server does not render.</template>

    <p>The text under the example.</p>
  </DemoShowcase>
</template>
