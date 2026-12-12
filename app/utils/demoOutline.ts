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
 * The id a heading's words give: lowercase, its letters and digits, with a dash for anything else
 * between them, and accents taken off: "Four states, one status" is `four-states-one-status`.
 */
function slug(text: string) {
  return (
    text
      .normalize('NFKD')
      .replaceAll(/\p{Mn}/gu, '')
      .toLowerCase()
      .replaceAll(/[^\p{L}\p{N}]+/gu, '-')
      .replaceAll(/^-|-$/g, '') || 'section'
  )
}

/**
 * The outline of a demo's explanation: its sections, the h2s, each with its sub-sections, the h3s
 * after it, in the order the text has them. An h3 before the first h2 is a section of its own.
 *
 * A heading without an id is given one, from its words, which is the same on every load of the
 * same text, so a link to it keeps working. One that is taken already, in the page, is followed by
 * a number: `files`, then `files-2`. An id the page gave a heading stays as it is.
 *
 * @param body The explanation, rendered.
 */
export function readDemoOutline(body: Element): DemoOutlineSection[] {
  const document = body.ownerDocument
  const outline: DemoOutlineSection[] = []
  /** The last h2, which the h3s after it go under. */
  let section: DemoOutlineSection | undefined

  for (const heading of body.querySelectorAll<HTMLHeadingElement>('h2, h3')) {
    const text = (heading.textContent ?? '').replaceAll(/\s+/g, ' ').trim()
    if (!heading.id) {
      const base = slug(text)
      let id = base
      for (let count = 2; document.getElementById(id); count += 1) id = `${base}-${count}`
      heading.id = id
    }

    const entry = { id: heading.id, text }
    if (heading.localName === 'h3' && section) section.sections.push(entry)
    else {
      const next = { ...entry, sections: [] }
      outline.push(next)
      if (heading.localName === 'h2') section = next
    }
  }

  return outline
}
