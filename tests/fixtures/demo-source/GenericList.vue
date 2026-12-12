<script lang="ts">
// #region item
export interface Item {
  id: string
  label: string
}
// #endregion
// #region scripts
export const emptyLabel = 'Nothing yet'
</script>

<script
  setup
  lang="ts"
  generic="TItem extends { id: string; label: string }, TValue extends string | number"
>
// #region props
const props = defineProps<{ items: TItem[]; selected: TValue }>()
// #endregion
// #endregion scripts
</script>

<template>
  <ul>
    <li v-for="item in props.items" :key="item.id">{{ item.label }}</li>
    <li v-if="!props.items.length">{{ emptyLabel }}</li>
  </ul>
</template>

<style scoped>
/* #region styles */
ul {
  padding: 0;
}
</style>

<style lang="scss">
/* #region item-style */
li {
  list-style: none;

  &:empty {
    display: none;
  }
}
/* #endregion item-style */

/* #endregion */
</style>
