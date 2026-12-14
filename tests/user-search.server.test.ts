import { describe, expect, it } from 'vitest'
import { findUsers, foldForSearch } from './fixtures/stage/server/demos/user-search'

const names = (term: string) => findUsers(term).map((user) => user.name)

describe('foldForSearch', () => {
  it('drops case and accents, and writes đ as dj', () => {
    expect(foldForSearch('Niš')).toBe('nis')
    expect(foldForSearch('ĆIRIĆ')).toBe('ciric')
    expect(foldForSearch('Đorđević')).toBe('djordjevic')
  })
})

describe('findUsers', () => {
  it('finds people by name or by city', () => {
    expect(names('ma')).toEqual(['Marko Petrović', 'Ana Marković'])
    expect(names('Subotica')).toEqual(['Nikola Ilić'])
  })

  it('finds a city written without its accents', () => {
    expect(names('nis')).toEqual(['Jovana Nikolić', 'Luka Pavlović'])
  })

  it('finds Đ written as dj', () => {
    expect(names('djordj')).toEqual(['Milica Đorđević'])
  })

  it('finds nobody for an empty term or one that matches no one', () => {
    expect(findUsers('  ')).toEqual([])
    expect(findUsers('zz')).toEqual([])
  })
})
