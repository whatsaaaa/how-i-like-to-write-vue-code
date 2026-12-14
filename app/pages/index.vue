<script setup lang="ts">
useSeoMeta({
  title: 'How I like to write Vue code',
  description: 'Examples of how I like to write Vue code, each running beside its explanation.',
})
</script>

<template>
  <main class="home ws-prose">
    <h1>How I like to write Vue code</h1>
    <p>Examples of how I like to write Vue code, each running beside its explanation.</p>

    <h2 id="examples">Examples</h2>
    <ul>
      <li>
        <NuxtLink to="/demos/dumb-component">Dumb Components</NuxtLink>
      </li>
      <li>
        <NuxtLink to="/demos/smart-component">Smart Components</NuxtLink>
      </li>
      <li>
        <NuxtLink to="/demos/search-as-you-type">Search as you type</NuxtLink>: a composable that
        searches users while a person types
      </li>
    </ul>
  </main>
</template>

<style scoped>
.home {
  max-width: calc(var(--ws-size-content) + 2 * var(--ws-space-16));
  margin-inline: auto;
  padding: var(--ws-space-64) var(--ws-space-16);
}
</style>
