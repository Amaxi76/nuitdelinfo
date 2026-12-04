import { describe, expect, it } from 'vitest'
import { museumName, rooms } from '~/data/rooms'
import { assets } from '~/data/assets'
import { facades } from '~/museum/facades'
import { stages } from '~/museum/stages'

describe('Museum catalogue data (rooms & assets)', () => {
  it('defines a non-empty museum name and rooms', () => {
    expect(museumName.length).toBeGreaterThan(0)
    expect(rooms.length).toBeGreaterThanOrEqual(5)
  })

  it('has unique room ids and valid facade / stage references', () => {
    const ids = new Set<string>()
    for (const room of rooms) {
      expect(ids.has(room.id)).toBe(false)
      ids.add(room.id)
      expect(room.name.trim().length).toBeGreaterThan(0)
      expect(room.intro.trim().length).toBeGreaterThan(0)
      expect(facades[room.facade]).toBeTypeOf('function')
      if (room.stage) {
        expect(stages[room.stage]).toBeDefined()
      }
      expect(room.walls).toHaveLength(3)
    }
  })

  it('has unique exhibit ids and complete metadata on every wall', () => {
    const exhibitIds = new Set<string>()
    for (const room of rooms) {
      for (const wall of room.walls) {
        expect(wall.title.trim().length).toBeGreaterThan(0)
        expect(wall.exhibits.length).toBeGreaterThan(0)
        for (const exhibit of wall.exhibits) {
          expect(exhibitIds.has(exhibit.id)).toBe(false)
          exhibitIds.add(exhibit.id)
          expect(exhibit.name.trim().length).toBeGreaterThan(0)
          expect(exhibit.teaser.trim().length).toBeGreaterThan(0)
          expect(exhibit.description.trim().length).toBeGreaterThan(0)
          expect(exhibit.facts.length).toBeGreaterThan(0)
          expect(exhibit.model || assets[exhibit.id]).toBeTruthy()
        }
      }
    }
  })
})
