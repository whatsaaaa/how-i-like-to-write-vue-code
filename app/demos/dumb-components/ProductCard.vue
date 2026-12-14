<script setup lang="ts">
defineProps<{ name: string; price: number; inStock: boolean }>()

const emit = defineEmits<{ addToCart: [] }>()
</script>

<template>
  <article>
    <h3>{{ name }}</h3>
    <p>{{ price }}</p>
    <slot name="badge" />
    <button :disabled="!inStock" @click="emit('addToCart')">Add</button>
  </article>
</template>
