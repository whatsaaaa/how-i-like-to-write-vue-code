<script lang="ts">
/**
 * A way a demo's server can answer, which the reader picks under the example. The server plays out
 * `slow`, `empty` and `fails` on the demo's requests (server/middleware/demo-scenario.ts), and any
 * other id answers as usual; the example is handed the id as well.
 */
export interface DemoScenario {
  id: string
  /** Its name in the bar, a word: Answers, Slow, Empty, Fails. */
  label: string
}
</script>

<script setup lang="ts">
/**
 * The bar at the foot of the example where the reader picks a scenario: a group named Scenario,
 * the design system's segmented control, with its label before it. More scenarios than fit scroll
 * inside the bar, and in a bar narrower than 25rem the label gives up its room.
 */
const props = defineProps<{
  scenarios: readonly DemoScenario[]
}>()

/** The id of the scenario chosen. */
const scenario = defineModel<string>({ required: true })

const id = useId()
const labelId = `${id}-label`

const options = computed(() => props.scenarios.map(({ id, label }) => ({ value: id, label })))
</script>

<template>
  <div class="demo-scenario-bar">
    <span :id="labelId" class="demo-scenario-bar__label">Scenario</span>
    <DemoSegmented v-model="scenario" :options="options" :aria-labelledby="labelId" />
  </div>
</template>

<style scoped>
.demo-scenario-bar {
  overflow-x: auto;
  scrollbar-width: none;
  container-type: inline-size;
}

/* the scenarios keep their room, and the bar scrolls when they need more than it has */
.demo-scenario-bar > .demo-segmented {
  max-width: none;
}

.demo-scenario-bar__label {
  flex: none;
  color: var(--ws-color-text-secondary);
  font: var(--ws-text-label-sm);
}

/* On a phone the label gives its room to the scenarios; the group keeps it as its name. */
@container (width < 25rem) {
  .demo-scenario-bar__label {
    display: none;
  }
}
</style>
