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
