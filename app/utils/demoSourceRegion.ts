/**
 * The region of a file by its name, or, where the file has none of that name, the regions it has,
 * for the author of the page: "Its regions: types, log." or "It has no regions.".
 *
 * @param source The file, as its `?source` import gives it.
 * @param name The region's name, as its `#region` marker gives it.
 */
export function demoSourceRegion(source: DemoSource, name: string): DemoSourceRegion | string {
  const region = Object.hasOwn(source.regions, name) ? source.regions[name] : undefined
  if (region) return region

  const names = Object.keys(source.regions)
  return names.length ? `Its regions: ${names.join(', ')}.` : 'It has no regions.'
}
