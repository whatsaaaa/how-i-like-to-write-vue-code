<script setup lang="ts">
import ProductList from '~/demos/smart-components/ProductList.vue'
import ProductListVue from '~/demos/smart-components/ProductList.vue?source'
import productTs from '~/demos/smart-components/product.ts?source'
import ProductCardVue from '~/demos/dumb-components/ProductCard.vue?source'
import productsServer from '~~/server/demos/products.ts?source'

definePageMeta({ layout: 'demo' })

/** How the server answers the products: as usual, after two seconds, with none, or not at all. */
const scenarios = [
  { id: 'answers', label: 'Answers' },
  { id: 'slow', label: 'Slow' },
  { id: 'empty', label: 'Empty' },
  { id: 'fails', label: 'Fails' },
]

useSeoMeta({
  title: 'Smart components',
  description:
    'What makes a Vue component smart, when to make one, and a product list built as one.',
})
</script>

<template>
  <DemoShowcase
    title="Smart component"
    kind="component"
    :sources="[ProductListVue, productTs, ProductCardVue, productsServer]"
    :scenarios="scenarios"
  >
    <template #example="{ scenario }">
      <ProductList :key="scenario" />
    </template>

    <template #lead>
      A smart component knows the app. It fetches the data, makes the decisions and wires dumb
      components together. This one runs a shop shelf around the product card from the last demo.
    </template>

    <h2 id="what-makes-it-smart">What makes a component smart</h2>
    <p>A smart component belongs to one app, and that is fine.</p>

    <h3 id="what-it-does">What it does</h3>
    <ul>
      <li>Fetches data, with <code>useFetch</code> or <code>useAsyncData</code>.</li>
      <li>Reads stores, <code>useState</code>, the route and the runtime config.</li>
      <li>Makes business decisions.</li>
      <li>Listens to the events of its children and acts on them.</li>
      <li>Chooses which dumb components to show and what to give them.</li>
    </ul>

    <h3 id="what-it-doesnt-do">What it doesn't do</h3>
    <ul>
      <li>Draw details: the insides of the card stay the card's.</li>
      <li>Reach into the state of a child through a template ref.</li>
      <li>Try to be reusable: it only makes sense in this app.</li>
    </ul>

    <h2 id="the-shelf">The shelf in the example</h2>
    <p>
      Four cards, one running low, one sold out, and a count of what is in the cart. Every card is
      the same height, with or without a badge. They are
      <DemoRef :source="ProductCardVue">ProductCard.vue</DemoRef> from the dumb component demo: the
      list adds nothing to it.
    </p>

    <h2 id="data-in">Data in: one fetch, at the top</h2>
    <p>The list asks for all the products once:</p>
    <DemoSnippet :source="ProductListVue" region="fetch" />
    <p>
      One request serves the whole shelf, and the card stays usable with data from anywhere.
      <code>useFetch</code> returns the data, a status, an error and <code>refresh</code>.
    </p>
    <DemoCallout kind="tip" title="Why not $fetch in onMounted">
      <p>
        <code>useFetch</code> runs in the server render and hands its answer to the browser, so the
        page does not ask twice.
      </p>
    </DemoCallout>
    <p>
      The route stays a thin handler. The products live in
      <DemoRef :source="productsServer">server/demos/products.ts</DemoRef>.
    </p>

    <h2 id="decisions">Decisions: from what the server says to what the card shows</h2>
    <p>The server sends a stock number. The list decides what it means:</p>
    <DemoSnippet :source="ProductListVue" region="decide" />
    <p>
      The rule lives in one place and the card is told the answer, as with <code>canCancel</code>.
    </p>

    <h3 id="filling-the-slot">Filling the slot</h3>
    <p>A product running low gets a tag through the card's <code>badge</code> slot:</p>
    <DemoSnippet :source="ProductListVue" region="badge" />

    <h2 id="events-up">Events up: what Add means here</h2>
    <p>The card says Add was pressed. The list decides that it means putting it in the cart:</p>
    <DemoSnippet :source="ProductListVue" region="cart" />
    <DemoCallout kind="tip" title="Try it">
      <p>Press Add twice on one card and watch the count. The sold-out card cannot be added.</p>
    </DemoCallout>

    <h2 id="states">Four states, one status</h2>
    <DemoSnippet :source="ProductListVue" region="states" />
    <div class="ws-table">
      <table>
        <thead>
          <tr>
            <th>State</th>
            <th>What the list shows</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Pending</td>
            <td class="ws-table__text">A loading line</td>
          </tr>
          <tr>
            <td>Success with products</td>
            <td class="ws-table__text">The shelf</td>
          </tr>
          <tr>
            <td>Success with none</td>
            <td class="ws-table__text">A line that says the shelf is empty</td>
          </tr>
          <tr>
            <td>Error</td>
            <td class="ws-table__text">
              A callout with a Try again button that calls <code>refresh()</code>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <p>The card never sees a loading state: waiting is the job of the smart component.</p>
    <DemoCallout kind="tip" title="Try it">
      <p>Choose Slow, Empty and Fails under the example.</p>
    </DemoCallout>

    <h2 id="keep-it-thin">Keep it thin</h2>
    <p>
      A smart component is getting fat when mapping code piles up, the cart logic grows, or a second
      page needs the same fetch or cart. The fix is logic moved out into
      <NuxtLink to="/demos/composable">composables</NuxtLink>, such as <code>useProducts</code> and
      <code>useCart</code>, not more components with more props.
    </p>
    <DemoCallout kind="warning">
      <p>
        A smart component with ten boolean props to make it reusable is a dumb component in
        disguise, and a confused one.
      </p>
    </DemoCallout>

    <h2 id="files">Files</h2>
    <ul>
      <li><code>app/demos/smart-components/ProductList.vue</code>: the smart component</li>
      <li><code>app/demos/smart-components/product.ts</code>: the type the server and app share</li>
      <li><code>app/demos/dumb-components/ProductCard.vue</code>: reused as it is</li>
      <li><code>server/demos/products.ts</code>: the products</li>
      <li>
        <code>server/api/demos/products.get.ts</code>: the route, <code>/api/demos/products</code>
      </li>
    </ul>
  </DemoShowcase>
</template>
