// What an import that ends in `?source` gives: modules/demo-source.ts makes it when the app is
// built, from the file at the import's path.

/** Where a part of a file is in the file as the Code view shows it, without its marker lines. */
interface DemoSourceLines {
  /** Its first line, counted from 1. */
  start: number
  /** Its last line, counted from 1. */
  end: number
}

/** A named part of a file, cut out by `#region` and `#endregion` marker comments. */
interface DemoSourceRegion {
  /** The region's lines without its indent and without marker lines. */
  code: string
  /** The code highlighted by Shiki with the design system's code theme. */
  html: string
  /** Where the region is in the file's code, which the Code view marks. */
  lines: DemoSourceLines
}

/** A file of the project, as a demo shows it. */
interface DemoSource {
  /** The file's name, such as `useUserSearch.ts`. */
  name: string
  /** The file's path from the project's root, such as `app/demos/user-search/useUserSearch.ts`. */
  path: string
  /** The file's extension, such as `ts` or `vue`. */
  lang: string
  /** The file's text without its marker lines: what Copy copies. */
  code: string
  /** The code highlighted by Shiki with the design system's code theme. */
  html: string
  /** The file's regions by name. */
  regions: Record<string, DemoSourceRegion>
}

declare module '*?source' {
  const source: DemoSource
  export default source
}
