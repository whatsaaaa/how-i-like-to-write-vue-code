<script setup lang="ts">
// A demo page whose snippet names a region its file does not have: increment, misspelled.
import counterTs from './counter.ts?source'
</script>

<template>
  <DemoShowcase title="Missing region" kind="composable" :sources="[counterTs]">
    <p>The counter adds one:</p>
    <DemoSnippet :source="counterTs" region="incremnt" />
  </DemoShowcase>
</template>
