<script setup lang="ts">
import fieldExampleVue from '../../examples/FieldExample.vue?source'

definePageMeta({ layout: 'demo' })

useSeoMeta({ title: 'A long explanation' })
</script>

<template>
  <DemoShowcase title="A long explanation" kind="store" :sources="[fieldExampleVue]">
    <template #example>
      <p>The example, which the explanation is about.</p>
    </template>

    <template #lead>
      An explanation of seven sections, some with sub-sections, long enough to have an outline.
    </template>

    <h2 id="what-the-store-holds">What the store holds</h2>
    <p>
      The store keeps the orders of a small shop in Novi Sad: who ordered, what, and where it goes.
      Marko Petrović orders a lamp to Belgrade, Milica Đorđević two chairs to Niš, and Jovana
      Nikolić a table to Kragujevac. Each order is one record, and the store keeps them in the order
      they came in.
    </p>
    <p>
      Nothing outside the store changes an order. A component reads what it needs through a getter
      and asks for a change through an action, so every change has one place where it happens.
    </p>

    <h2 id="getters">Getters</h2>
    <p>
      A getter is a value worked out from the state: the orders still open, the orders of one city,
      the total of a day. It is worked out again only when the state it reads changes.
    </p>
    <h3 id="open-orders">Open orders</h3>
    <p>
      The orders that have not shipped yet, newest first. The list under the example shows them, and
      it follows every action without a line of code of its own.
    </p>
    <h3 id="orders-by-city">Orders by city</h3>
    <p>
      The orders grouped by the city they go to: Belgrade, Novi Sad, Niš, Kragujevac and Subotica,
      each with its own count.
    </p>

    <h2 id="actions">Actions</h2>
    <p>
      An action is the one way to change the state. It can be asynchronous: it can ask the server
      first and change the state once the answer is in.
    </p>
    <h3 id="adding-an-order">Adding an order</h3>
    <p>
      Stefan Jovanović orders a shelf to Subotica: the action checks the order, adds it at the end
      and gives it the next number.
    </p>
    <h3 id="shipping-an-order">Shipping an order</h3>
    <p>An order that ships leaves the open orders, and the count of its city goes down by one.</p>

    <h2 id="four-states-one-status">Four states, one status</h2>
    <p>
      The store says where it is with one status: idle, loading, done or failed. A component never
      guesses what to show; it reads the status and the orders.
    </p>

    <h2 id="errors">Errors</h2>
    <p>
      An action that fails leaves the state as it was and sets the status to failed, with the
      error's message. The example shows it in a callout, with a button that tries again.
    </p>
    <h3 id="trying-again">Trying again</h3>
    <p>The button runs the action again, and the callout goes once the order is in.</p>

    <h2 id="testing-the-store">Testing the store</h2>
    <p>
      Each getter and each action has a test of its own. The tests make a fresh store for every
      case, so no case depends on the one before it.
    </p>
    <p>
      Ana Marković, Nikola Ilić, Teodora Stanković and Luka Pavlović are the people of the tests: an
      order each, to every city the shop sends to.
    </p>

    <h2 id="files">Files</h2>
    <p>The demo is one file, the example, which the Code view shows.</p>
    <p>
      The text ends here. The last sections are short, so the text cannot scroll far enough to bring
      them to the top of its half.
    </p>
  </DemoShowcase>
</template>
