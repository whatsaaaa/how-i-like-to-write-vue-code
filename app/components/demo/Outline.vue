<script setup lang="ts">
import { parseQuery } from 'vue-router'
import type { DemoOutlineSection } from '~/utils/demoOutline'

/**
 * The outline of a long explanation: a button, Outline, that opens a list of the text's headings
 * under it, a navigation of links, the sections with their sub-sections. The list opens on the
 * edge of `anchor` that `align` names, so it can stand on the text's own edge.
 *
 * Choosing a heading closes the list, scrolls the text until the heading stands under the bar
 * that stays, as the headings' scroll margin says, and moves the focus to it. The address takes the
 * heading's hash, in place, as it takes the view and the file. A link opened in a new tab or copied
 * is a link to the heading like any other.
 *
 * Escape, a press outside the list or the focus leaving it closes the list, and the focus goes back
 * to the button. The button is the system's ghost button, at the size of the bars.
 */
const props = withDefaults(
  defineProps<{
    outline: readonly DemoOutlineSection[]
    /**
     * Which edge of the anchor the list stands on. At the start the button begins its row, with its
     * label on the row's edge, as the list's edge is.
     */
    align?: 'start' | 'end'
    /** What the list opens under. By default the button. */
    anchor?: Element
  }>(),
  { align: 'end', anchor: undefined },
)

const appConfig = useAppConfig()
const route = useRoute()
const router = useRouter()

const open = ref(false)

/** The heading chosen, which takes the focus once the list has closed. */
let chosen: HTMLElement | undefined

/** The heading of a link pressed in the list: the list closes, and the text goes to it. */
function choose(event: MouseEvent, id: string) {
  // a link opened in a new tab or window, or saved, does what a link does
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  chosen = document.getElementById(id) ?? undefined
  open.value = false
}

/** Shows a heading under the bar, gives it the focus and names it in the address. */
function show(heading: HTMLElement) {
  // as the system asks: nothing moves smoothly
  heading.scrollIntoView({ block: 'start', behavior: 'instant' })
  // a heading takes the focus from a script only, and is not a stop of the Tab key
  if (!heading.hasAttribute('tabindex')) heading.tabIndex = -1
  heading.focus({ preventScroll: true })

  // In place of router.replace(), which would scroll the window to the heading as well, and
  // without a step in the history, so Back leaves the page. The router's record follows.
  const { fullPath, href } = router.resolve({
    path: route.path,
    query: parseQuery(location.search),
    hash: `#${heading.id}`,
  })
  history.replaceState({ ...history.state, current: fullPath }, '', href)
}

/** The list has closed: the focus goes to the heading chosen, or back to the button. */
function closed(event: Event) {
  const heading = chosen
  chosen = undefined
  if (!heading) return
  event.preventDefault()
  show(heading)
}

const content = computed(() => ({
  side: 'bottom' as const,
  align: props.align,
  sideOffset: 8,
  'aria-label': 'Outline',
  onCloseAutoFocus: closed,
}))
</script>

<template>
  <UPopover v-model:open="open" :content="content" :reference="anchor">
    <DemoAction
      class="demo-outline"
      :at-start="align === 'start'"
      label="Outline"
      :trailing-icon="appConfig.ui.icons.chevronDown"
    />

    <template #content>
      <nav class="demo-outline__nav" aria-label="Outline">
        <ol class="demo-outline__list">
          <li v-for="section in outline" :key="section.id">
            <a
              class="demo-outline__link"
              :href="`#${section.id}`"
              @click="choose($event, section.id)"
            >
              {{ section.text }}
            </a>
            <ol v-if="section.sections.length" class="demo-outline__list">
              <li v-for="sub in section.sections" :key="sub.id">
                <a
                  class="demo-outline__link demo-outline__link--sub"
                  :href="`#${sub.id}`"
                  @click="choose($event, sub.id)"
                >
                  {{ sub.text }}
                </a>
              </li>
            </ol>
          </li>
        </ol>
      </nav>
    </template>
  </UPopover>
</template>

<style scoped>
/*
 * The list: of one width, in whole pixels, so its edge stands on the anchor's to the pixel, and a
 * long heading wraps; and as tall as there is room for under the button, where it scrolls. Each link has room around its words for the ring
 * drawn inside it, and the list takes the room back from the panel's padding, so the words stand
 * as far from the panel's edge on every side.
 */
.demo-outline__nav {
  --demo-outline-room: var(--ws-space-8);

  width: 16rem;
  max-height: calc(
    var(--reka-popover-content-available-height, 100dvh) - 2 *
      (var(--ws-overlay-panel-padding) + var(--ws-overlay-border-width) - var(--demo-outline-room))
  );
  margin: calc(-1 * var(--demo-outline-room));
  overflow-y: auto;
  overscroll-behavior: contain;
}

.demo-outline__list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.demo-outline__link {
  display: flex;
  align-items: center;
  min-height: var(--ws-control-height-sm);
  padding: var(--ws-space-4) var(--demo-outline-room);
  color: var(--ws-color-text);
  font: var(--ws-text-label-sm);
  text-decoration: none;
}

.demo-outline__link--sub {
  padding-inline-start: calc(var(--demo-outline-room) + var(--ws-space-16));
  color: var(--ws-color-text-secondary);
}

.demo-outline__link:hover {
  color: var(--ws-color-interactive);
}

/* the list scrolls, so the ring is drawn inside the link, where no edge cuts it off */
.demo-outline__link:focus-visible {
  border-radius: var(--ws-radius-sm);
  outline-offset: calc(-1 * var(--ws-border-width-medium));
}

@media (prefers-reduced-motion: no-preference) {
  .demo-outline__link {
    transition: color var(--ws-motion-duration-fast);
  }
}
</style>
