<script setup lang="ts">
import fieldExampleVue from '../../examples/FieldExample.vue?source'
import longLineTs from '../../examples/snippets/long-line.ts?source'

definePageMeta({ layout: 'demo' })

useSeoMeta({ title: 'Writing a demo' })
</script>

<template>
  <DemoShowcase title="Writing a demo" kind="component" :sources="[fieldExampleVue]">
    <template #example>
      <p>The example, which the explanation is about.</p>
    </template>

    <template #lead>An explanation with a callout of each kind and two snippets.</template>

    <DemoCallout>
      <p>A note without a title.</p>
    </DemoCallout>

    <h2 id="snippets">Snippets</h2>
    <p>A file with a line longer than the text is wide:</p>
    <DemoSnippet :source="longLineTs" />
    <p>The whole example:</p>
    <DemoSnippet :source="fieldExampleVue" />

    <h2 id="callouts">Callouts</h2>
    <DemoCallout title="Note">
      <p>A note, with a title.</p>
    </DemoCallout>
    <DemoCallout kind="tip" title="Try it">
      <p>Type a name into the field.</p>
    </DemoCallout>
    <DemoCallout kind="warning" title="Warning">
      <p>A warning.</p>
    </DemoCallout>
    <DemoCallout kind="danger" title="Danger">
      <p>A danger.</p>
    </DemoCallout>
  </DemoShowcase>
</template>
