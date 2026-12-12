<script setup lang="ts">
/**
 * An action in a bar of the demo, as Reset, Open and Copy are: the design system's ghost button,
 * its label a word, at sm in a bar and at xs in the row of the files. With `to` it is a link.
 *
 * The last action of its row ends its label on the row's gutter: its box reaches into the gutter
 * by its padding and its border. One that begins its row, `atStart`, starts its label on it.
 */
withDefaults(
  defineProps<{
    label: string
    size?: 'sm' | 'xs'
    /** The address it leads to, which makes it a link. */
    to?: string
    /** An icon after the label, as the chevron of a button that opens a list. */
    trailingIcon?: string
    /** It begins its row, which its label starts on. */
    atStart?: boolean
  }>(),
  { size: 'sm', to: undefined, trailingIcon: undefined, atStart: false },
)

defineSlots<{
  /** What goes before the label, as Copy's tick. */
  leading?: () => unknown
}>()
</script>

<template>
  <UButton
    class="demo-action"
    :data-size="size"
    :data-at-start="atStart || undefined"
    :label="label"
    :to="to"
    :trailing-icon="trailingIcon"
    color="neutral"
    variant="ghost"
    :size="size"
  >
    <template v-if="$slots.leading" #leading>
      <slot name="leading" />
    </template>
  </UButton>
</template>

<style scoped>
.demo-action {
  --demo-action-padding: var(--ws-space-12);

  flex: none;
}

.demo-action[data-size='xs'] {
  --demo-action-padding: var(--ws-space-10);
}

.demo-action[data-at-start] {
  margin-inline-start: calc(
    -1 * (var(--demo-action-padding) + var(--ws-control-border-width-rest))
  );
}

.demo-action:last-child {
  margin-inline-end: calc(-1 * (var(--demo-action-padding) + var(--ws-control-border-width-rest)));
}

/* the ring is drawn inside the button, so the edge of the half does not cut it off */
.demo-action:focus-visible {
  outline-offset: calc(-1 * var(--ws-border-width-medium));
}
</style>
