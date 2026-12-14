<script setup lang="ts">
import ProductCard from '~/demos/dumb-components/ProductCard.vue'
import ProductCardVue from '~/demos/dumb-components/ProductCard.vue?source'
import sneakers from '~/demos/dumb-components/sneakers.jpg'

definePageMeta({ layout: 'demo' })

useSeoMeta({
  title: 'Dumb components',
  description:
    'What makes a Vue component dumb, when to make one, and a product card built as one.',
})
</script>

<template>
  <DemoShowcase title="Dumb component" kind="component" :sources="[ProductCardVue]">
    <template #example>
      <ProductCard name="Sneakers" :price="25" in-stock :image="sneakers" />
    </template>

    <template #lead>
      A dumb component, also called presentational or "pure UI", only renders what it's given and
      reports what the user does. It never decides anything about the app.
    </template>

    <h2 id="what-makes-it-dumb">What makes a component dumb</h2>
    <p>In Vue and Nuxt terms, a dumb component keeps to a few rules.</p>

    <h3 id="what-it-does">What it does</h3>
    <ul>
      <li>Takes all its data through props.</li>
      <li>Talks to its parent only through emits or <code>v-model</code>.</li>
      <li>Offers slots where the parent can put content of its own.</li>
      <li>
        May keep local UI state, such as <code>isOpen</code>, hover or focus. That's still dumb: the
        state is about how the component looks, not about the app's data.
      </li>
    </ul>

    <h3 id="what-it-doesnt-do">What it doesn't do</h3>
    <ul>
      <li>
        Fetch data: no <code>useFetch</code>, <code>useAsyncData</code>, <code>$fetch</code> or
        <code>fetch</code>.
      </li>
      <li>
        Read global state: no Pinia stores, <code>useState</code> or <code>useRuntimeConfig</code>.
      </li>
      <li>
        Know about routing: no <code>useRoute</code>, <code>useRouter</code> or
        <code>navigateTo</code>.
      </li>
      <li>
        Make business decisions, such as whether a user may cancel an order. It's told the answer
        instead, with a boolean prop like <code>canCancel</code>.
      </li>
      <li>
        Pull in app-level services with <code>inject</code>, at least ideally: an injected service
        is a dependency its props don't show.
      </li>
    </ul>

    <h2 id="the-product-card">The product card</h2>
    <p>
      The card in the example is <code>ProductCard.vue</code>, and it keeps to every one of these
      rules. Everything it shares with the outside world is its props and one event:
    </p>
    <DemoSnippet :source="ProductCardVue" region="contract" />
    <ul>
      <li>
        <strong>Data comes in through props.</strong> The name, the price, the photo and whether the
        product is in stock are all the card knows. It doesn't know where they came from: an API, a
        store or, as here, the page itself.
      </li>
      <li>
        <strong>What happens goes out as an event.</strong> Pressing Add only emits
        <code>addToCart</code>. The card doesn't put anything in a cart: whoever listens decides
        what adding means.
      </li>
      <li>
        <strong>A slot holds what the card can't know.</strong> The parent can put a New or a Sale
        tag in the
        <DemoRef :source="ProductCardVue" region="badge"><code>badge</code> slot</DemoRef>, so the
        card needs no prop for every kind of badge.
      </li>
    </ul>
    <p>
      The only thing the card decides is how to draw what it's told. When <code>inStock</code> is
      false, the Add button is disabled. Whether the product is in stock is the parent's call: the
      card only shows the answer.
    </p>
    <DemoSnippet :source="ProductCardVue" region="add" />
    <DemoCallout title="Pressing Add does nothing here">
      <p>
        This page doesn't listen for <code>addToCart</code>, so nothing happens. That's the point:
        what adding to a cart means is up to the parent, and the card can't know it.
      </p>
    </DemoCallout>

    <h2 id="when-to-make-it-dumb">When to make a component dumb</h2>
    <DemoCallout kind="tip" title="Ask one question">
      <p>
        Would this component still make sense in a different app? If yes, make it dumb. If it only
        makes sense here, it's smart, and that's fine.
      </p>
    </DemoCallout>
    <p>Make it dumb when:</p>
    <ul>
      <li>It's used in two or more places, or clearly will be.</li>
      <li>It belongs in a design system or a shared package.</li>
      <li>Its job is how things look, not which data they show.</li>
      <li>You want to test or preview it on its own.</li>
    </ul>
    <p>Let it be smart when:</p>
    <ul>
      <li>
        It's a page, a layout or the root of a feature, such as <code>CheckoutForm</code> or
        <code>OrderDetailsPanel</code>.
      </li>
      <li>
        It's used once, and making it dumb would only move the same <code>useFetch</code> call one
        level up.
      </li>
      <li>
        Keeping it dumb would mean passing props down through two, three or more layers. Prop
        drilling like that is a sign the boundary is in the wrong place.
      </li>
    </ul>

    <h2 id="start-smart">Start smart, pull dumb pieces out later</h2>
    <p>
      The practical default is to start smart and extract dumb pieces when reuse shows up, rather
      than design the split up front. Pulling a dumb <code>OrderSummaryCard</code> out of a smart
      <code>OrderPage</code> the moment you need it a second time is cheap. Splitting everything
      ahead of time leaves you with a pile of one-use "presentational" components, 12 props each,
      and nothing gained.
    </p>
  </DemoShowcase>
</template>
