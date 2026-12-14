<script setup lang="ts">
import UserSearch from '../../examples/user-search/UserSearch.vue'

useSeoMeta({ title: 'Search as you type, the page alone' })
</script>

<template>
  <main class="user-search-page">
    <UserSearch />
  </main>
</template>

<style scoped>
.user-search-page {
  display: grid;
  justify-items: center;
  align-content: start;
  min-height: 100dvh;
  padding: var(--ws-space-32) var(--ws-space-16);
  background: var(--ws-color-surface);
}
</style>
