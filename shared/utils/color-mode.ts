const COLOR_MODE_MESSAGE = 'demo:color-mode'

/**
 * What the page in a frame asks the page around it for the theme with, as it starts, once it
 * listens for the answer: a ColorModeMessage.
 */
export const COLOR_MODE_ASK = 'demo:color-mode?'

/** The themes a page shows, whatever the reader chose: light or dark. */
export const COLOR_MODES = ['light', 'dark'] as const

export type ColorMode = (typeof COLOR_MODES)[number]

/**
 * What the page around a frame sends the page in it, so it shows the theme shown there: the theme
 * itself, `light` or `dark`, never the reader's choice, which only the page around it remembers.
 */
export interface ColorModeMessage {
  type: typeof COLOR_MODE_MESSAGE
  theme: ColorMode
}

/** Whether a color mode's value is a theme a page shows. */
export const isColorMode = (value: unknown): value is ColorMode =>
  COLOR_MODES.includes(value as ColorMode)

/** The message that gives the page in a frame the theme given. */
export const colorModeMessage = (theme: ColorMode): ColorModeMessage => ({
  type: COLOR_MODE_MESSAGE,
  theme,
})

/** Whether what a window was sent is a ColorModeMessage. */
export const isColorModeMessage = (data: unknown): data is ColorModeMessage =>
  typeof data === 'object' &&
  data !== null &&
  'type' in data &&
  data.type === COLOR_MODE_MESSAGE &&
  'theme' in data &&
  isColorMode(data.theme)

/** Where the head script of a page in a frame leaves the theme of the page around it it found. */
export const FRAME_THEME_GLOBAL = '__DEMO_FRAME_THEME__'

/**
 * The head script of a page in a frame, after the color mode's own: it shows the theme of the page
 * around it from the first paint, in place of the choice remembered, as the color mode shows one,
 * and leaves it in FRAME_THEME_GLOBAL for the app. It reads that page itself, which only a page of
 * the same site may: with any other, or none, it does nothing, and the theme comes as a message.
 */
export const frameColorModeScript = `(function(){try{if(self===top)return;var c=parent.document.documentElement.classList,t=c.contains('dark')?'dark':c.contains('light')?'light':'',m=window.__NUXT_COLOR_MODE__;if(!t||!m)return;m.removeColorScheme(m.value);m.addColorScheme(t);m.value=t;window[${JSON.stringify(FRAME_THEME_GLOBAL)}]=t}catch(e){}})()`
