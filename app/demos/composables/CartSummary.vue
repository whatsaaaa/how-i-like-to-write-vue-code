<script setup lang="ts">
import { useCart } from './useCart'

// #region calls
const { count, empty } = useCart()
// #endregion calls
</script>

<template>
  <div class="cart-summary">
    <p class="cart-summary__count" role="status">{{ count }} in cart</p>
    <UButton
      label="Empty"
      color="neutral"
      variant="outline"
      size="sm"
      :disabled="!count"
      @click="empty"
    />
  </div>
</template>

<style scoped>
.cart-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--ws-space-16);
  width: 100%;
}

.cart-summary__count {
  color: var(--ws-color-text-secondary);
  font: var(--ws-text-label);
  font-variant-numeric: tabular-nums;
}
</style>
