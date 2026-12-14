<script setup lang="ts">
import ProductCard from '~/demos/dumb-components/ProductCard.vue';
import ProductCardVue from '~/demos/dumb-components/ProductCard.vue?source';
import sneakers from '~/demos/dumb-components/sneakers.jpg'

definePageMeta({ layout: 'demo' })

useSeoMeta({
  title: 'Dumb components',
  description: 'Dumb components'
})
</script>

<template>
  <DemoShowcase
    title="Dumb component"
    kind="component"
    :sources="[ProductCardVue]"
  >
    <template #example>
      <ProductCard
        name="Sneakers"
        :price="25"
        in-stock
        :image="sneakers"
      />
    </template>

    <template #lead>
      A dumb component (also called presentational or "pure UI") only renders what it's given and
      reports what happened. It doesn't decide anything about the app.
    </template>

    <p>In Vue/Nuxt terms that means:</p>

    <h5>What it does</h5>
    <ul>
      <li>Takes all data through props.</li>
      <li>Communicates upward only through emits or v-model.</li>
      <li>Exposes customization points through slots.</li>
      <li>
        Can hold local UI state like isOpen, hover or focus. That's still dumb, because the
        state is about presentation, not the domain.
      </li>
    </ul>

    <h5>What it doesn't do</h5>
    <ul>
      <li>No data fetching (useFetch, useAsyncData, fetch).</li>
      <li>No global or store access (Pinia stores, useState, useRuntimeConfig).</li>
      <li>No routing awarness (useRoute, useRouter, navigateTo).</li>
      <li>
        No business rules, such as deciding if a user may cancel an order. It gets told
        canCancel: boolean.
      </li>
      <li>Ideally no inject of app-level services either, since that's hidden dependency.</li>
    </ul>

    <h3>Would this component still make sense in different app?</h3>
    <p>
      Ask yourself this question, if the answer is yes, make it dumb. If it only makes sense
      here, it's smart, and that's fine.
    </p>
    <p>Make it dumb when:</p>
    <ul>
      <li>It's used in two or more places, or clearly will be.</li>
      <li>It belongs to design system or shared package.</li>
      <li>Its job is how things look, not what data they show.</li>
      <li>You want to test or preview it in isolation.</li>
    </ul>
    <p>Let it be smart when:</p>
    <ul>
      <li>It's page, a layout or feature root (CheckoutForm, OrderDetailsPanel).</li>
      <li>It's used once and making it dumb would only move the same useFetch call one level up.</li>
      <li>Keeping it dumb would cause prop drilling through 2-3+ layers, a sign that boundary is in the wrong place.</li>
    </ul>
    <p>
      The practical default: start smart, and extract dumb pieces when reuse shows up.
      Don't design the split upfront. Pulling a dumb OrderSummaryCard out of a smart OrderPage the moment
      you need it a second time is cheap. Pre-splitting everything gives you a pile of
      one-use "presentational" components with 12 props each and no real benefit.
    </p>
  </DemoShowcase>
</template>
