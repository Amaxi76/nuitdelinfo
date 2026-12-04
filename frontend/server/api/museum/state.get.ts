import { defineEventHandler } from 'h3'
import { getMuseumState, getTopExhibits, getTotalLikes } from '../../utils/museumState'

export default defineEventHandler(() => {
  const snapshot = getMuseumState()
  return {
    likes: snapshot.likes,
    totalLikes: getTotalLikes(snapshot),
    top: getTopExhibits(5, snapshot).map(({ exhibit, room, likes }) => ({
      id: exhibit.id,
      name: exhibit.name,
      roomId: room.id,
      roomName: room.name,
      likes,
    })),
    guestbook: snapshot.guestbook,
  }
})
