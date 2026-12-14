<script setup lang="ts">
/**
 * An example that asks its server for the users matching "ma" as it starts, as one that loads its
 * data does: on the server for the page's first render, and in the browser when it is reached from
 * another page in the app.
 */
const { data, error } = await useFetch<unknown[]>('/api/demos/user-search', { query: { q: 'ma' } })
</script>

<template>
  <p class="fetching-example">{{ error ? 'Failed' : `${data?.length ?? 0} found` }}</p>
</template>
