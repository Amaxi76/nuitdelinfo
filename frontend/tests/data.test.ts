import { describe, expect, it } from 'vitest'
import { assets } from '~/data/assets'
import { cookieModel, cookies, cookieWalls } from '~/data/cookies'
import { memes } from '~/data/memes'
import { museumName, rooms } from '~/data/rooms'
import { centerpiece } from '~/data/toilettes'
import { facades } from '~/museum/facades'
import { buildModel } from '~/museum/models'
import { stages } from '~/museum/stages'

describe('Museum catalogue data (rooms, assets, cookies, memes & toilettes)', () => {
  it('defines a non-empty museum name and rooms', () => {
    expect(museumName.length).toBeGreaterThan(0)
    expect(rooms.length).toBeGreaterThanOrEqual(5)
  })

  it('has unique room ids and valid facade / stage / special-room references', () => {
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
      if (room.walls) {
        expect(room.walls).toHaveLength(3)
      } else {
        expect(room.cookieLab || room.arcade || room.casino || room.techLab || room.id === 'commodites').toBeTruthy()
      }
    }
  })

  it('has unique exhibit ids and complete metadata on every standard room wall', () => {
    const exhibitIds = new Set<string>()
    for (const room of rooms) {
      if (!room.walls) continue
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

  it('validates special room data catalogues (cookies, memes, toilettes)', () => {
    expect(cookieWalls).toHaveLength(3)
    expect(buildModel[cookieModel.model]).toBeTypeOf('function')
    expect(cookies.length).toBeGreaterThanOrEqual(5)
    for (const c of cookies) {
      expect(c.id.length).toBeGreaterThan(0)
      expect(c.name.length).toBeGreaterThan(0)
      expect(c.description.length).toBeGreaterThan(0)
    }

    expect(memes.length).toBeGreaterThanOrEqual(10)
    for (const m of memes) {
      expect(m.id.length).toBeGreaterThan(0)
      expect(m.title.length).toBeGreaterThan(0)
      expect(m.info.length).toBeGreaterThan(0)
    }

    expect(buildModel[centerpiece.model]).toBeTypeOf('function')
    expect(centerpiece.sections.length).toBeGreaterThanOrEqual(4)
  })
})
