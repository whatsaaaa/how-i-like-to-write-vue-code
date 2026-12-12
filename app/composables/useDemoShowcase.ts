import type { InjectionKey } from 'vue'

/** What a DemoShowcase offers the explanation in it: a way to show a part of its code. */
export interface DemoShowcaseContext {
  /** The files the showcase shows, in the order of their tabs. */
  sources: () => readonly DemoSource[]
  /**
   * Shows a file of the showcase in its Code view, scrolled to the region named and with its lines
   * marked, or at its start without a region, and gives the focus to the code.
   */
  show: (source: DemoSource, region?: string) => Promise<void>
  /** The id of the words that say what pressing a part of the text that points at code does. */
  hint: string
}

const key: InjectionKey<DemoShowcaseContext> = Symbol('DemoShowcase')

/** Offers the showcase to the parts of its explanation. */
export function provideDemoShowcase(context: DemoShowcaseContext) {
  provide(key, context)
}

/** The showcase around a part of an explanation, or undefined outside of one. */
export function useDemoShowcase() {
  return inject(key, undefined)
}

/**
 * Whether a showcase can show a file, as one of its own, and the region named, as one the file
 * has. Undefined when it can; else what is wrong, for the author of the page.
 */
export function demoShowcaseProblem(
  showcase: DemoShowcaseContext | undefined,
  source: DemoSource,
  region: string | undefined,
) {
  if (!showcase) return 'needs a DemoShowcase around it, whose code it shows.'

  const paths = showcase.sources().map(({ path }) => path)
  if (!paths.includes(source.path))
    return `points at ${source.path}, which is not one of the showcase's files: ${paths.join(', ')}.`

  if (region !== undefined && !Object.hasOwn(source.regions, region)) {
    const names = Object.keys(source.regions)
    const known = names.length ? `Its regions: ${names.join(', ')}.` : 'It has no regions.'
    return `points at the region "${region}" of ${source.path}, which has none of that name. ${known}`
  }
}
