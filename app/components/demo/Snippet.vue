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

// The highlighted code without Shiki's <pre> around it: the figure draws its own, with the
// system's padding and background instead of the inline colors of the theme.
const html = computed(() => code.value.html.replace(/^<pre\b[^>]*>|<\/pre>$/g, ''))
</script>

<template>
  <figure class="ws-code demo-snippet">
    <figcaption>
      <span class="demo-snippet__name">{{ source.name }}</span>
      <span>{{ source.lang }}</span>
    </figcaption>
    <!-- The code scrolls sideways, so the keyboard can reach it, and scroll it. -->
    <!-- eslint-disable-next-line vue/no-v-html -- highlighted at build time, from the project's own files -->
    <pre class="demo-snippet__code" tabindex="0" v-html="html" />
  </figure>
</template>

<style scoped>
/* Code that reaches its end does not pass the wheel on to the text. */
.demo-snippet__code {
  overscroll-behavior-x: contain;
}

/* the ring is drawn inside the code, so the rounded frame around it does not cut it off */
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
</style>
