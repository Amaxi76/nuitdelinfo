import { createError, defineEventHandler, readBody } from 'h3'
import { getTopExhibits, getTotalLikes, likeExhibit } from '../../utils/museumState'

export default defineEventHandler(async (event) => {
  const body = await readBody<{ exhibitId?: string }>(event).catch(() => ({} as { exhibitId?: string }))
  const exhibitId = typeof body?.exhibitId === 'string' ? body.exhibitId.trim() : ''
  const result = likeExhibit(exhibitId)
  if (!result.ok) {
    throw createError({ statusCode: 404, statusMessage: result.error })
  }
  return {
    exhibitId: result.exhibitId,
    likes: result.likes,
    totalLikes: getTotalLikes(result.state),
    top: getTopExhibits(5, result.state).map(({ exhibit, room, likes }) => ({
      id: exhibit.id,
      name: exhibit.name,
      roomId: room.id,
      roomName: room.name,
      likes,
    })),
    allLikes: result.state.likes,
  }
})
