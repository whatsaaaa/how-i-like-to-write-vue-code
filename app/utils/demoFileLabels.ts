/**
 * The names a demo's files go by, in its tabs and in its address: each file's name, and for files
 * of one name as many of their folders as tell them apart, as `parts/Row.vue` and `rows/Row.vue`.
 *
 * @param paths The files' paths from the project's root, with forward slashes.
 */
export function demoFileLabels(paths: readonly string[]): string[] {
  const files = paths.map((path) => ({ segments: path.split('/'), depth: 1 }))
  const labelOf = ({ segments, depth }: (typeof files)[number]) => segments.slice(-depth).join('/')

  for (;;) {
    const labels = files.map(labelOf)
    const clashing = files.filter(
      (file, index) =>
        file.depth < file.segments.length &&
        labels.indexOf(labels[index]!) !== labels.lastIndexOf(labels[index]!),
    )
    if (clashing.length === 0) return labels
    for (const file of clashing) file.depth += 1
  }
}
