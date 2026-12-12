<script setup lang="ts">
/**
 * A snippet of code in the explanation of a demo: the design system's `ws-code` figure, the file's
 * name and its language as the caption, and the code under it, highlighted when the app was built.
 * It shows a file as a `?source` import gives it, or one named region of it:
 *
 *   <DemoSnippet :source="useUserSearchTs" region="watch" />
 *
 * Code is never typed into the template: a snippet is a real file, or a region of one, so it is
 * the code that runs, or at least code that is linted and type-checked as the rest is. A region
 * that the file does not have throws while the page renders, so a renamed region fails the test
 * that renders every demo page rather than showing nothing.
 *
 * A long line is not wrapped: the code scrolls sideways in its frame.
 *
 * In a showcase whose files it is one of, the file's name in the caption is a button that does
 * what a DemoRef does: it shows the file in the Code view with the snippet's region marked, or at
 * its start for a whole file. A snippet of a file the showcase does not run, such as a version to
 * avoid, has a plain caption.
 */
const props = defineProps<{
  /** The file, as its `?source` import gives it. */
  source: DemoSource
  /** The region of the file to show, as its `#region` marker names it. Without it, the file. */
  region?: string
}>()

const code = computed(() => {
  const { source, region } = props
  if (region === undefined) return source

  const shown = Object.hasOwn(source.regions, region) ? source.regions[region] : undefined
  if (!shown) {
    const names = Object.keys(source.regions)
    const known = names.length ? `Its regions: ${names.join(', ')}.` : 'It has no regions.'
    throw new Error(`${source.path} has no region named "${region}". ${known}`)
  }
  return shown
})

const showcase = useDemoShowcase()
const pointsAtCode = computed(() => !demoShowcaseProblem(showcase, props.source, props.region))

function show() {
  if (showcase && pointsAtCode.value) void showcase.show(props.source, props.region)
}

// The highlighted code without Shiki's <pre> around it: the figure draws its own, with the
// system's padding and background instead of the inline colors of the theme.
const html = computed(() => code.value.html.replace(/^<pre\b[^>]*>|<\/pre>$/g, ''))
</script>

<template>
  <figure class="ws-code demo-snippet">
    <figcaption>
      <button
        v-if="pointsAtCode"
        type="button"
        class="demo-snippet__name demo-snippet__show"
        data-theme="dark"
        :aria-describedby="showcase?.hint"
        @click="show"
      >
        {{ source.name }}
      </button>
      <span v-else class="demo-snippet__name">{{ source.name }}</span>
      <span>{{ source.lang }}</span>
    </figcaption>
    <!-- The code scrolls sideways, so the keyboard can reach it, and scroll it. -->
    <!-- eslint-disable-next-line vue/no-v-html -- highlighted at build time, from the project's own files -->
    <pre class="demo-snippet__code" data-theme="dark" tabindex="0" v-html="html" />
  </figure>
</template>

<style scoped>
/* Code that reaches its end does not pass the wheel on to the text. */
.demo-snippet__code {
  overscroll-behavior-x: contain;
}

/*
 * The ring is drawn inside the code, so the rounded frame around it does not cut it off. The code
 * is in the dark theme, as it is drawn in both, so the ring reads on it in both.
 */
.demo-snippet__code:focus-visible {
  border-radius: 0;
  outline-offset: calc(-1 * var(--ws-border-width-medium));
}

/* The caption is one line: a long name is cut short rather than push the language out of it. */
.demo-snippet__name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/*
 * The name that shows the file in the code looks as the caption does, over the caption's whole
 * height, and is marked as a control under the pointer. It is in the dark theme, as the code is,
 * so its ring reads on the caption in both themes. The ring is drawn inside it, as the frame cuts
 * off what is outside, with room around the name that leaves the name where it was.
 */
.demo-snippet__show {
  align-self: stretch;
  margin: 0 calc(-1 * var(--ws-space-6));
  padding: 0 var(--ws-space-6);
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  text-align: start;
  cursor: pointer;
}

.demo-snippet__show:hover {
  color: var(--ws-code-text);
  text-decoration: underline;
  text-decoration-thickness: var(--ws-border-width-thin);
  text-underline-offset: 0.2em;
}

.demo-snippet__show:focus-visible {
  border-radius: 0;
  outline-offset: calc(-1 * var(--ws-border-width-medium));
}
</style>
