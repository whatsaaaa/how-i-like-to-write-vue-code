<script lang="ts">
/** What a callout is: a note by default, or a tip, a warning or a danger. */
export type DemoCalloutKind = 'note' | 'tip' | 'warning' | 'danger'
</script>

<script setup lang="ts">
/**
 * A callout in the explanation of a demo: the design system's `ws-callout`, a bar in the color of
 * its kind beside its text, with an optional title over the text. Its body is the default slot, in
 * paragraphs:
 *
 *   <DemoCallout kind="tip" title="Try it">
 *     <p>Type a name, then another one before the first answer arrives.</p>
 *   </DemoCallout>
 */
withDefaults(
  defineProps<{
    kind?: DemoCalloutKind
    /** The label over the text, with the icon of its kind. */
    title?: string
  }>(),
  { kind: 'note', title: undefined },
)

defineSlots<{
  /** The text of the callout, as paragraphs. */
  default: () => unknown
}>()
</script>

<template>
  <aside class="ws-callout demo-callout" :class="kind !== 'note' && `ws-callout--${kind}`">
    <p v-if="title" class="ws-callout__title">{{ title }}</p>
    <slot />
  </aside>
</template>

<style scoped>
/* Without a title the text opens the callout: it starts at the padding, as the title would. */
.demo-callout > :slotted(:first-child) {
  margin-top: 0;
}
</style>
