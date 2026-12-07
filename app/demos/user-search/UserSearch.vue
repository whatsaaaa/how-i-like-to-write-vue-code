<script setup lang="ts">
import { useUserSearch } from './useUserSearch'

const { term, users, status, isEmpty, retry } = useUserSearch()
</script>

<template>
  <form class="user-search" role="search" @submit.prevent>
    <UFormField label="Name or city" help='Try "ma", "Niš" or "zz".'>
      <UInput
        v-model="term"
        class="user-search__field"
        type="search"
        :ui="{ base: '[&::-webkit-search-cancel-button]:appearance-none' }"
      />
    </UFormField>

    <p class="user-search__status" role="status">
      <span v-if="status === 'loading'" class="ws-state ws-state--active">Searching</span>
      <template v-else-if="isEmpty">No users match "{{ term.trim() }}".</template>
      <template v-else-if="status === 'done'">{{ users.length }} found</template>
    </p>

    <aside v-if="status === 'failed'" class="ws-callout ws-callout--danger">
      <p class="ws-callout__title">Search failed</p>
      <p>The users could not be loaded.</p>
      <UButton
        class="user-search__retry"
        label="Try again"
        color="neutral"
        variant="outline"
        size="sm"
        @click="retry"
      />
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
/* one column as wide as the form, whatever the field holds */
.user-search {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  width: 100%;
  max-width: 26rem;
}

.user-search__field {
  width: 100%;
}

.user-search__status {
  min-height: 1.5rem;
  margin-top: var(--ws-space-20);
  color: var(--ws-color-text-secondary);
  font: var(--ws-text-label);

  /* the term it quotes may have no place to break */
  overflow-wrap: anywhere;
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
  margin-top: var(--ws-space-10);
}

.user-search__state {
  margin-top: var(--ws-space-32);
}
</style>
