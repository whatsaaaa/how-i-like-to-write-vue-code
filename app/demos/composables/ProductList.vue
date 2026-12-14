<script setup lang="ts">
import ProductCard from '../dumb-components/ProductCard.vue'
import { useCart } from './useCart'
import { useProducts } from './useProducts'

// #region calls
const { shelf, status, error, refresh } = useProducts()
const { add } = useCart()
// #endregion calls
</script>

<template>
  <section class="product-list">
    <!-- #region states -->
    <p v-if="status === 'pending'" class="ws-state ws-state--active">Loading products</p>

    <aside v-else-if="error" class="ws-callout ws-callout--danger">
      <p class="ws-callout__title">Products failed to load</p>
      <p>The shelf could not be loaded.</p>
      <UButton
        label="Try again"
        color="neutral"
        variant="outline"
        size="sm"
        @click="() => refresh()"
      />
    </aside>

    <p v-else-if="!shelf.length">No products on the shelf.</p>

    <ul v-else class="product-list__shelf">
      <li v-for="product in shelf" :key="product.id">
        <ProductCard
          :name="product.name"
          :price="product.price"
          :in-stock="product.inStock"
          :image="product.image"
          @add-to-cart="add(product)"
        >
          <!-- #region badge -->
          <template v-if="product.isLow" #badge>
            <p class="product-list__badge">Only {{ product.stock }} left</p>
          </template>
          <!-- #endregion badge -->
        </ProductCard>
      </li>
    </ul>
    <!-- #endregion states -->
  </section>
</template>

<style scoped>
.product-list {
  display: grid;
  gap: var(--ws-space-20);
  width: 100%;
}

/* as many cards per row as fit, each as wide as the card allows */
.product-list__shelf {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr));
  gap: var(--ws-space-20);
  list-style: none;
  margin: 0;
  padding: 0;
}

/* a card as tall as the tallest of its row */
.product-list__shelf > li {
  display: grid;
}

.product-list__badge {
  color: var(--ws-color-text-secondary);
  font: var(--ws-text-label);
}
</style>
