<script setup lang="ts">
import ClickCounter from './ClickCounter.vue'
import source from './ClickCounter.vue?source'
</script>

<template>
  <ClickCounter />
  <pre>{{ source.code }}</pre>
</template>
