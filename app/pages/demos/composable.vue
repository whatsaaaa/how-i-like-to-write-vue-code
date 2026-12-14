<script setup lang="ts">
import CartSummary from '~/demos/composables/CartSummary.vue'
import CartSummaryVue from '~/demos/composables/CartSummary.vue?source'
import ProductList from '~/demos/composables/ProductList.vue'
import ProductListVue from '~/demos/composables/ProductList.vue?source'
import useCartTs from '~/demos/composables/useCart.ts?source'
import useCartModuleTs from '~/demos/composables/snippets/useCartModule.ts?source'
import useCartRefTs from '~/demos/composables/snippets/useCartRef.ts?source'
import useProductsTs from '~/demos/composables/useProducts.ts?source'
import smartProductListVue from '~/demos/smart-components/ProductList.vue?source'
import productTs from '~/demos/smart-components/product.ts?source'
import ProductCardVue from '~/demos/dumb-components/ProductCard.vue?source'
import productsServer from '~~/server/demos/products.ts?source'
import useCartTest from '~~/tests/nuxt/use-cart.test.ts?source'

definePageMeta({ layout: 'demo' })

/** How the server answers the products: as usual, after two seconds, with none, or not at all. */
const scenarios = [
  { id: 'answers', label: 'Answers' },
  { id: 'slow', label: 'Slow' },
  { id: 'empty', label: 'Empty' },
  { id: 'fails', label: 'Fails' },
]

useSeoMeta({
  title: 'Composables',
  description:
    'What a composable is, when to pull logic out into one, and a shelf and a cart summary that share a cart.',
})
</script>

<template>
  <DemoShowcase
    title="Composable"
    kind="composable"
    :sources="[
      useProductsTs,
      useCartTs,
      ProductListVue,
      CartSummaryVue,
      productTs,
      ProductCardVue,
      productsServer,
    ]"
    :scenarios="scenarios"
  >
    <template #example="{ scenario }">
      <div class="cart-example">
        <CartSummary />
        <ProductList :key="scenario" />
      </div>
    </template>

    <template #lead>
      A composable is a function that carries what a component should not: its state, its rules and
      its requests. This one takes the fetch and the cart out of the shelf from the last demo, so a
      second component can share the cart.
    </template>

    <h2 id="what-is-a-composable">What a composable is</h2>
    <p>A composable is a plain function that uses Vue's reactivity, and it keeps to a few rules.</p>

    <h3 id="what-it-does">What it does</h3>
    <ul>
      <li>Has a name that starts with <code>use</code>.</li>
      <li>Holds state with <code>ref</code> and <code>computed</code>.</li>
      <li>
        Calls Vue's and Nuxt's own composables, such as <code>useFetch</code>,
        <code>useState</code> and <code>useRoute</code>.
      </li>
      <li>Returns refs and functions.</li>
      <li>
        Cleans up after itself when its caller goes, with <code>onScopeDispose</code>, such as a
        timer it started.
      </li>
    </ul>

    <h3 id="what-it-doesnt-do">What it doesn't do</h3>
    <ul>
      <li>Render anything: that stays with components.</li>
      <li>
        Get called outside <code>setup</code>: not in a click handler, after an
        <code>await</code> or in a timer.
      </li>
      <li>Keep state at the top of its module, where every visitor to the server shares it.</li>
    </ul>
    <DemoCallout kind="tip" title="Where the files go">
      <p>
        In Nuxt, the files in <code>app/composables/</code> are imported for you. This demo keeps
        its two in its own folder and imports them, as every demo does.
      </p>
    </DemoCallout>

    <h2 id="the-shelf-again">The same shelf, one more caller</h2>
    <p>
      The shelf is the one from the last demo, with a cart summary above it. The shelf looks and
      works as it did: only where its logic lives has moved.
      <DemoRef :source="ProductCardVue">ProductCard.vue</DemoRef> did not change again.
    </p>

    <h2 id="when-to-pull-it-out">When to pull logic out</h2>
    <p>
      The smart component demo names three signs in
      <NuxtLink to="/demos/smart-component#keep-it-thin">Keep it thin</NuxtLink>: mapping code piles
      up, the cart logic grows, or a second component or page needs the same fetch or cart. Here it
      is the third: the cart summary needs the cart. In the smart component, the cart was a ref only
      the list could see:
    </p>
    <DemoSnippet :source="smartProductListVue" region="cart" />
    <DemoCallout title="Not a rule to pull everything out">
      <p>A few lines with one caller can stay in the component.</p>
    </DemoCallout>

    <h2 id="use-products">useProducts: the fetch, with a name</h2>
    <p>The request moved out as it was, into a function:</p>
    <DemoSnippet :source="useProductsTs" region="fetch" />
    <p>
      The low-stock rule moved with it. The component still only shows the answer, as with
      <code>canCancel</code>, and every caller of <code>useProducts</code> gets the same one:
    </p>
    <DemoSnippet :source="useProductsTs" region="decide" />
    <DemoCallout kind="warning" title="Call it at the top of setup">
      <p>
        A composable that calls <code>useFetch</code> or <code>useState</code> can only be called
        where they can: at the top of <code>setup</code>. Nuxt warns in development when
        <code>useFetch</code> runs after the component has mounted.
      </p>
    </DemoCallout>

    <h2 id="use-cart">useCart: the cart and its rule</h2>
    <p>The rule from the smart component moved too: a sold-out product is not added.</p>
    <DemoSnippet :source="useCartTs" region="add" />
    <p>
      The composable returns the cart as <code>readonly</code>, its count, <code>add</code> and
      <code>empty</code>. Only its own functions change the cart, so there is one way in.
    </p>
    <DemoSnippet :source="useCartTs" region="return" />

    <h2 id="where-the-cart-lives">Where the cart lives</h2>
    <p>
      Two components share the cart only if it lives outside the function. There are three places to
      put it, and two of them are wrong.
    </p>

    <h3 id="a-ref-inside">A ref inside the function</h3>
    <p>
      Each call makes a new cart, so the summary would say 0 while the shelf fills a cart of its
      own:
    </p>
    <DemoSnippet :source="useCartRefTs" />

    <h3 id="a-ref-at-the-top">A ref at the top of the module</h3>
    <p>
      There is one cart in the browser, but the server keeps the module between requests. A cart the
      server fills for one visitor, from their session say, is the next visitor's too:
    </p>
    <DemoSnippet :source="useCartModuleTs" />
    <DemoCallout kind="danger" title="One cart for every visitor">
      <p>
        The demo cannot show this live, as its server never fills the cart. In an app that does, it
        shows one visitor's cart to another.
      </p>
    </DemoCallout>

    <h3 id="use-state">useState</h3>
    <p>The cart is kept under a key:</p>
    <DemoSnippet :source="useCartTs" region="state" />
    <p>
      That gives one cart per visitor, made in the server render and handed to the browser with the
      page. The key names the cart across the app. The value is plain data, as it goes into the
      page.
    </p>
    <DemoCallout kind="tip" title="Try it">
      <p>
        Press Add on two cards, then Empty in the summary: both components follow. Then press Reset:
        the components start again and the cart keeps its count. A reload empties it.
      </p>
    </DemoCallout>

    <h2 id="return-refs">Return refs, so callers can destructure</h2>
    <p>The shelf calls both composables and takes what it needs:</p>
    <DemoSnippet :source="ProductListVue" region="calls" />
    <p>The summary only needs the count and a way to empty the cart:</p>
    <DemoSnippet :source="CartSummaryVue" region="calls" />
    <p>
      Each is a ref of its own, so each stays live when it is taken out. Destructuring one reactive
      object would lose that.
    </p>
    <p>
      What stayed in the smart component is the four states, the badge and the wiring of the cards,
      as in <NuxtLink to="/demos/smart-component#states">its table of states</NuxtLink>.
    </p>

    <h2 id="testing-it">Testing it on its own</h2>
    <p>
      The cart's rule is tested without mounting a component: two callers share one cart, a sold-out
      product is not added, and Empty clears it for both. The test lives in
      <code>tests/nuxt/</code>, as <code>useState</code> needs the Nuxt app.
    </p>
    <DemoSnippet :source="useCartTest" />

    <h2 id="when-its-not-enough">When a composable is not enough</h2>
    <p>
      <code>useState</code> holds plain data under a key. When the cart needs actions of its own,
      devtools or persistence, or many features read and change it, it wants a store: the next
      article.
    </p>

    <h2 id="files">Files</h2>
    <ul>
      <li><code>app/demos/composables/useProducts.ts</code>: the fetch and the low-stock rule</li>
      <li><code>app/demos/composables/useCart.ts</code>: the cart and its rule</li>
      <li>
        <code>app/demos/composables/ProductList.vue</code>: the smart component, now two calls
      </li>
      <li><code>app/demos/composables/CartSummary.vue</code>: the second caller of the cart</li>
      <li>
        <code>app/demos/composables/snippets/</code>: the two versions of the cart to avoid, shown
        only
      </li>
      <li><code>app/demos/smart-components/product.ts</code>: the type, reused as it is</li>
      <li><code>app/demos/dumb-components/ProductCard.vue</code>: reused as it is</li>
      <li>
        <code>server/demos/products.ts</code>: the products, with the route
        <code>/api/demos/products</code>
      </li>
      <li><code>tests/nuxt/use-cart.test.ts</code>: the test of the cart</li>
    </ul>
  </DemoShowcase>
</template>

<style scoped>
.cart-example {
  display: grid;
  gap: var(--ws-space-20);
  width: 100%;
}
</style>
