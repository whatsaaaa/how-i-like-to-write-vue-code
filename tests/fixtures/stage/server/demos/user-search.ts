import type { User } from '../../app/examples/user-search/user'

/** The people the user search finds: a fixed list, so every visit finds the same ones. */
const people: readonly User[] = (
  [
    ['Marko Petrović', 'Belgrade'],
    ['Milica Đorđević', 'Novi Sad'],
    ['Jovana Nikolić', 'Niš'],
    ['Stefan Jovanović', 'Kragujevac'],
    ['Ana Marković', 'Belgrade'],
    ['Nikola Ilić', 'Subotica'],
    ['Teodora Stanković', 'Novi Sad'],
    ['Luka Pavlović', 'Niš'],
  ] as const
).map(([name, city], index) => ({ id: index + 1, name, city, country: 'Serbia' }))

/**
 * A text as a search compares it: in lower case and without its accents, so "nis" finds Niš.
 * Đ has no accent to take off, so it is written as the "dj" people type for it.
 */
export function foldForSearch(text: string): string {
  return text
    .toLocaleLowerCase('sr-Latn')
    .normalize('NFD')
    .replaceAll(/\p{Mark}/gu, '')
    .replaceAll('đ', 'dj')
}

/** The people whose name or city holds the term. An empty term finds nobody. */
export function findUsers(term: string): User[] {
  const wanted = foldForSearch(term.trim())
  if (!wanted) return []
  return people.filter((user) => foldForSearch(`${user.name} ${user.city}`).includes(wanted))
}
