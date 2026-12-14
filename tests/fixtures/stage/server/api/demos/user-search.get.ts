import { defineEventHandler, getQuery } from 'h3'
import { findUsers } from '../../demos/user-search'

/** The users whose name or city matches `q`, for the user search example. */
export default defineEventHandler((event) => {
  const { q } = getQuery(event)
  return findUsers(typeof q === 'string' ? q : '')
})
