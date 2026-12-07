<script setup lang="ts">
import { useId } from 'vue'
import { useUserSearch } from './useUserSearch'

const { term, users, status, isEmpty, retry } = useUserSearch()

const id = useId()
</script>

<template>
  <form class="user-search" role="search" @submit.prevent>
    <label class="user-search__label" :for="`${id}-term`">Name or city</label>
    <input
      :id="`${id}-term`"
      v-model="term"
      class="user-search__field"
      type="search"
      autocomplete="off"
      :aria-describedby="`${id}-hint`"
    />
    <p :id="`${id}-hint`" class="user-search__hint">Try "ma", "Niš" or "zz".</p>

    <p class="user-search__status" role="status">
      <span v-if="status === 'loading'" class="ws-state ws-state--active">Searching</span>
      <template v-else-if="isEmpty">No users match "{{ term.trim() }}".</template>
      <template v-else-if="status === 'done'">{{ users.length }} found</template>
    </p>

    <aside v-if="status === 'failed'" class="ws-callout ws-callout--danger">
      <p class="ws-callout__title">Search failed</p>
      <p>The users could not be loaded.</p>
      <button class="user-search__retry" type="button" @click="retry">Try again</button>
    </aside>

    <ul v-else-if="users.length" class="user-search__results">
      <li v-for="user in users" :key="user.id">
        <span class="user-search__name">{{ user.name }}</span>
        <span class="user-search__place">{{ user.city }}, {{ user.country }}</span>
      </li>
    </ul>

    <dl class="ws-pairs user-search__state" aria-label="What the composable returns">
      <div>
        <dt>term</dt>
        <dd>{{ term || '(empty)' }}</dd>
      </div>
      <div>
        <dt>status</dt>
        <dd>{{ status }}</dd>
      </div>
      <div>
        <dt>users</dt>
        <dd>{{ users.length }}</dd>
      </div>
    </dl>
  </form>
</template>

<style scoped>
.user-search {
  display: grid;
  width: 100%;
  max-width: 26rem;
}

.user-search__label {
  color: var(--ws-field-label-text-rest);
  font: var(--ws-text-label);
  font-weight: var(--ws-font-weight-semibold);
}

.user-search__field {
  height: var(--ws-control-height-md);
  margin-top: var(--ws-space-6);
  padding-inline: var(--ws-space-12);
  border: var(--ws-control-border-width-rest) solid var(--ws-field-border-rest);
  border-radius: var(--ws-control-radius);
  background: var(--ws-field-bg-rest);
  color: var(--ws-field-text-rest);
  font: inherit;
}

.user-search__field:hover {
  border-color: var(--ws-field-border-hover);
}

/* The browser's own button that clears the field has no look of the design system's. */
.user-search__field::-webkit-search-cancel-button {
  appearance: none;
}

.user-search__hint {
  margin-top: var(--ws-space-6);
  color: var(--ws-field-help-text-rest);
  font: var(--ws-text-caption);
}

.user-search__status {
  min-height: 1.5rem;
  margin-top: var(--ws-space-20);
  color: var(--ws-color-text-secondary);
  font: var(--ws-text-label);
}

.user-search__results {
  margin-top: var(--ws-space-8);
  border-top: var(--ws-border-width-thin) solid var(--ws-color-border);
}

.user-search__results > li {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--ws-space-16);
  padding-block: var(--ws-space-10);
  border-bottom: var(--ws-border-width-thin) solid var(--ws-color-border);
}

.user-search__place {
  color: var(--ws-color-text-secondary);
  font: var(--ws-text-body-sm);
}

.user-search__retry {
  height: var(--ws-control-height-sm);
  margin-top: var(--ws-space-10);
  padding-inline: var(--ws-space-12);
  border: var(--ws-control-border-width-rest) solid var(--ws-button-secondary-border-rest);
  border-radius: var(--ws-control-radius);
  background: none;
  color: var(--ws-button-secondary-text-rest);
  font: var(--ws-text-label-sm);
  font-weight: var(--ws-font-weight-semibold);
  cursor: pointer;
}

.user-search__retry:hover {
  border-color: var(--ws-button-secondary-border-hover);
  background: var(--ws-button-secondary-bg-hover);
}

.user-search__state {
  margin-top: var(--ws-space-32);
}
</style>
