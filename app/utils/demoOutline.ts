/** A heading of a demo's explanation, as its outline lists it. */
export interface DemoOutlineHeading {
  /** The heading's id, the target of its link. */
  id: string
  /** The heading's words. */
  text: string
}

/** A section of the explanation, an h2, with its sub-sections, the h3s under it. */
export interface DemoOutlineSection extends DemoOutlineHeading {
  sections: DemoOutlineHeading[]
}

/**
 * The outline of a demo's explanation: its sections, the h2s, each with its sub-sections, the h3s
 * after it, in the order the text has them. An h3 before the first h2 is a section of its own.
 *
 * It lists the headings by the ids the page gives them, which are in the page as it is served, so
 * a link to one works before the app has taken over. A heading without an id, which no link can
 * reach, is left out.
 *
 * @param body The explanation, rendered.
 */
export function readDemoOutline(body: Element): DemoOutlineSection[] {
  const outline: DemoOutlineSection[] = []
  /** The last h2, which the h3s after it go under. */
  let section: DemoOutlineSection | undefined

  for (const heading of body.querySelectorAll<HTMLHeadingElement>('h2[id], h3[id]')) {
    const entry = {
      id: heading.id,
      text: (heading.textContent ?? '').replaceAll(/\s+/g, ' ').trim(),
    }
    if (heading.localName === 'h3' && section) section.sections.push(entry)
    else {
      const next = { ...entry, sections: [] }
      outline.push(next)
      if (heading.localName === 'h2') section = next
    }
  }

  return outline
}
