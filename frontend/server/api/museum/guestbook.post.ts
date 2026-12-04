import { createError, defineEventHandler, readBody } from 'h3'
import { addGuestbookEntry } from '../../utils/museumState'

export default defineEventHandler(async (event) => {
  const body = await readBody<{ author?: string; nom?: string; message?: string }>(event).catch(
    () => ({} as { author?: string; nom?: string; message?: string }),
  )
  const result = addGuestbookEntry(body?.author ?? body?.nom, body?.message, 'web')
  if (!result.ok) {
    throw createError({ statusCode: 400, statusMessage: result.error })
  }
  return {
    entry: result.entry,
    guestbook: result.state.guestbook,
  }
})
