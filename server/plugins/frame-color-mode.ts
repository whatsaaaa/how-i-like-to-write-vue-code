// A page in a frame shows the theme of the page around it from the first paint: its head script
// comes last in the <head>, after the color mode's, which shows the choice remembered, and which
// the color mode's own server plugin adds before the plugins of the project run.
export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('render:html', (html) => {
    html.head.push(`<script>${frameColorModeScript}</script>`)
  })
})
