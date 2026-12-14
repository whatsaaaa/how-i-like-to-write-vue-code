<script setup lang="ts">
// #region contract
defineProps<{
  name: string
  price: number
  inStock: boolean
  image: string
}>()

const emit = defineEmits<{ addToCart: [] }>()
// #endregion contract
</script>

<template>
  <article class="product-card">
    <!-- the name under it already says what the photo shows -->
    <img class="product-card__image" :src="image" alt="" />
    <h3 class="product-card__name">{{ name }}</h3>
    <p class="product-card__price">${{ price }}</p>
    <!-- a row of its own, so a card without a badge is as tall as one with it -->
    <div class="product-card__badge">
      <!-- #region badge -->
      <slot name="badge" />
      <!-- #endregion badge -->
    </div>
    <!-- #region add -->
    <button class="product-card__add" :disabled="!inStock" @click="emit('addToCart')">Add</button>
    <!-- #endregion add -->
  </article>
</template>

<style scoped>
/* a panel as the design system's card spec draws it, one column as wide as its content allows */
.product-card {
  display: grid;
  justify-items: start;
  gap: var(--ws-space-8);
  width: 100%;
  max-width: 18rem;
  padding: var(--ws-space-20);
  border: var(--ws-border-width-thin) solid var(--ws-color-border);
  border-radius: var(--ws-radius-lg);
  background: var(--ws-color-surface);
  color: var(--ws-color-text);
}

/* one shape whatever the file's, the photo cut to fill it */
.product-card__image {
  width: 100%;
  aspect-ratio: 3 / 2;
  margin-bottom: var(--ws-space-8);
  border-radius: var(--ws-radius-md);
  background: var(--ws-color-raised);
  object-fit: cover;
}

.product-card__badge {
  min-height: 1.5rem;
}

.product-card__name {
  font: var(--ws-text-h4);
  letter-spacing: var(--ws-text-h4-letter-spacing);
}

.product-card__price {
  color: var(--ws-color-text-secondary);
  font: var(--ws-text-label);
  font-variant-numeric: tabular-nums;
}

/* the primary button of the button spec, across the card */
.product-card__add {
  justify-self: stretch;
  height: var(--ws-control-height-md);
  margin-top: var(--ws-space-8);
  padding-inline: var(--ws-space-20);
  border: var(--ws-control-border-width-rest) solid var(--ws-button-primary-bg-rest);
  border-radius: var(--ws-control-radius);
  background: var(--ws-button-primary-bg-rest);
  color: var(--ws-button-primary-text-rest);
  font-family: var(--ws-font-family-mono);
  font-size: var(--ws-text-label-font-size);
  font-weight: var(--ws-font-weight-semibold);
  cursor: pointer;
}

.product-card__add:focus-visible {
  outline: var(--ws-border-width-medium) solid var(--ws-color-interactive);
  outline-offset: 3px;
}

.product-card__add:disabled {
  border-color: var(--ws-button-border-disabled);
  background: transparent;
  color: var(--ws-button-text-disabled);
  cursor: not-allowed;
}

.product-card__add:hover:enabled {
  border-color: var(--ws-button-primary-bg-hover);
  background: var(--ws-button-primary-bg-hover);
}

.product-card__add:active:enabled {
  border-color: var(--ws-button-primary-bg-active);
  background: var(--ws-button-primary-bg-active);
}
</style>
