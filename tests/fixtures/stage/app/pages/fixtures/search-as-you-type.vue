<script setup lang="ts">
import UserSearch from '../../examples/user-search/UserSearch.vue'
import userSearchVue from '../../examples/user-search/UserSearch.vue?source'
import userTs from '../../examples/user-search/user.ts?source'
import usersApiTs from '../../examples/user-search/users.api.ts?source'
import useUserSearchTs from '../../examples/user-search/useUserSearch.ts?source'
import userSearchServer from '../../../server/demos/user-search.ts?source'

definePageMeta({ layout: 'demo' })

/** How the server answers the search: as usual, after two seconds, with nobody, or not at all. */
const scenarios = [
  { id: 'answers', label: 'Answers' },
  { id: 'slow', label: 'Slow' },
  { id: 'empty', label: 'Empty' },
  { id: 'fails', label: 'Fails' },
]

useSeoMeta({
  title: 'Search as you type',
  description:
    'A composable that searches users while a person types, and a component that uses it.',
})
</script>

<template>
  <DemoShowcase
    title="Search as you type"
    kind="composable"
    :sources="[useUserSearchTs, userSearchVue, usersApiTs, userTs, userSearchServer]"
    :scenarios="scenarios"
  >
    <template #example>
      <UserSearch />
    </template>

    <template #lead>
      A composable that searches users while a person types, and a small component that shows
      everything it returns.
    </template>

    <DemoCallout title="A fixture">
      <p>
        This page is a fixture of the browser tests: a composable demo with a request, scenarios and
        several files, so the tests can measure the showcase around it.
      </p>
    </DemoCallout>

    <h2 id="what-the-example-does">What the example does</h2>
    <p>
      Type a name or a city into the field and the list follows. The component is
      <code>UserSearch.vue</code> as it runs: it keeps no state of its own and only draws what the
      composable <code>useUserSearch</code> hands it.
    </p>
    <ul>
      <li>A search starts a quarter of a second after the last keystroke.</li>
      <li>A newer search replaces the one that is still on its way.</li>
      <li>An empty field clears the list without asking the server.</li>
    </ul>
    <p>
      The three rows under the list are what the composable returns, live. A subject with nothing to
      look at, such as a composable, a store or a request, shows its state this way.
    </p>

    <h2 id="where-the-state-lives">Where the state lives</h2>
    <p>
      Everything the search knows is in three refs: <code>term</code>, <code>users</code> and
      <code>status</code>. The component binds the field to <code>term</code> and reads the other
      two.
      <DemoRef :source="useUserSearchTs" region="watch">A watcher on <code>term</code></DemoRef>
      is the only place that starts a request, so there is one way in and nothing to keep in step:
    </p>
    <DemoSnippet :source="useUserSearchTs" region="watch" />
    <p>
      The snippet is cut from the real file when the site is built, so it changes when the file
      does.
    </p>

    <h2 id="one-request-at-a-time">One request at a time</h2>
    <p>
      A new term aborts the request still on its way with an <code>AbortController</code>, and the
      <DemoRef :source="usersApiTs">request helper</DemoRef> in <code>users.api.ts</code> passes the
      signal on to <code>$fetch</code>. The answer on screen goes at the same keystroke, so the list
      never shows an answer under a term it was not for, and a request that was aborted does not
      count as failed.
    </p>
    <DemoCallout kind="tip" title="Try it">
      <p>
        Choose Slow under the example, type <code>ma</code>, and while it says Searching, type on to
        <code>marko</code>. The slow answer for <code>ma</code> never shows: only the one for
        <code>marko</code> does.
      </p>
    </DemoCallout>

    <h2 id="four-states-one-status">Four states, one status</h2>
    <p>The component never guesses what to show. It reads <code>status</code> and the list:</p>
    <div class="ws-table">
      <table>
        <thead>
          <tr>
            <th>Status</th>
            <th>What the component shows</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><code>idle</code></td>
            <td class="ws-table__text">The field and its hint, nothing else</td>
          </tr>
          <tr>
            <td><code>loading</code></td>
            <td class="ws-table__text">The word Searching, next to a dot</td>
          </tr>
          <tr>
            <td><code>done</code></td>
            <td class="ws-table__text">
              How many users were found and the list, or a line that says nobody matches
            </td>
          </tr>
          <tr>
            <td><code>failed</code></td>
            <td class="ws-table__text">
              A callout that says what failed and a button that asks again
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <h2 id="files">Files</h2>
    <p>
      The demo is six files. Four are in
      <code>tests/fixtures/stage/app/examples/user-search/</code>:
    </p>
    <ul>
      <li><code>useUserSearch.ts</code>: the composable, the subject of this demo</li>
      <li><code>UserSearch.vue</code>: the component that uses it</li>
      <li><code>users.api.ts</code>: the request helper</li>
      <li><code>user.ts</code>: the types they share with the server</li>
    </ul>
    <p>
      The other two answer the request. They are in <code>server/</code>, as Nuxt serves only the
      routes it finds there:
    </p>
    <ul>
      <li>
        <code>api/demos/user-search.get.ts</code>: the route the request helper calls,
        <code>/api/demos/user-search</code>
      </li>
      <li>
        <code>demos/user-search.ts</code>: the people it can find, and how a term matches them
      </li>
    </ul>
    <p>
      Switch the example to Code to read them. It shows every file but the route, which only hands
      the term on to the search.
    </p>
  </DemoShowcase>
</template>
