const COLOR_MODE_MESSAGE = 'demo:color-mode'

/**
 * What the page in a frame asks the page around it for the theme with, as it starts, once it
 * listens for the answer: a ColorModeMessage.
 */
export const COLOR_MODE_ASK = 'demo:color-mode?'

/**
 * What the page around a frame sends the page in it, so it takes the theme the reader chose there:
 * the color mode's preference, `system`, `light` or `dark`.
 */
export interface ColorModeMessage {
  type: typeof COLOR_MODE_MESSAGE
  preference: string
}

/** The message that gives the page in a frame the preference given. */
export const colorModeMessage = (preference: string): ColorModeMessage => ({
  type: COLOR_MODE_MESSAGE,
  preference,
})

/** Whether what a window was sent is a ColorModeMessage. */
export const isColorModeMessage = (data: unknown): data is ColorModeMessage =>
  typeof data === 'object' &&
  data !== null &&
  'type' in data &&
  data.type === COLOR_MODE_MESSAGE &&
  'preference' in data &&
  typeof data.preference === 'string'
