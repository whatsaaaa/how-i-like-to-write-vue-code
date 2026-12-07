import { describe, expect, it } from 'vitest'
import { demoFileLabels } from '../app/utils/demoFileLabels'

describe('demoFileLabels', () => {
  it('names each file by its name', () => {
    expect(
      demoFileLabels(['app/demos/user-search/UserSearch.vue', 'server/demos/user-search.ts']),
    ).toEqual(['UserSearch.vue', 'user-search.ts'])
  })

  it('adds as many folders as tell files of one name apart, and only to them', () => {
    expect(
      demoFileLabels([
        'app/demos/table/parts/Row.vue',
        'app/demos/table/rows/Row.vue',
        'app/demos/table/Table.vue',
      ]),
    ).toEqual(['parts/Row.vue', 'rows/Row.vue', 'Table.vue'])
    expect(demoFileLabels(['a/x/Row.vue', 'b/x/Row.vue'])).toEqual(['a/x/Row.vue', 'b/x/Row.vue'])
  })

  it('stops at the whole path, for a file given twice', () => {
    expect(demoFileLabels(['app/a.ts', 'app/a.ts'])).toEqual(['app/a.ts', 'app/a.ts'])
  })
})
