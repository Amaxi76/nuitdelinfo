import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { findExhibit, findRoom, getAllExhibits, rooms } from '../shared/data/rooms'
import {
  addGuestbookEntry,
  getExhibitLikes,
  getMuseumState,
  getRoomLikes,
  getTopExhibits,
  getTotalLikes,
  likeExhibit,
  resetMuseumState,
  sanitizeField,
} from '../server/utils/museumState'

describe('Shared catalogue helpers & museum state store', () => {
  beforeEach(() => {
    resetMuseumState(null)
  })

  afterEach(() => {
    resetMuseumState(null)
  })

  it('finds rooms and exhibits from the shared catalogue', () => {
    expect(findRoom('sports')?.id).toBe('sports')
    expect(findRoom('inconnue')).toBeUndefined()

    const all = getAllExhibits()
    expect(all.length).toBeGreaterThanOrEqual(9) // wall exhibits only: the tech lab, casino, cookie lab, arcade and toilets have none
    const first = all[0]!
    expect(findExhibit(first.exhibit.id)?.room.id).toBe(first.room.id)
    expect(findExhibit('introuvable')).toBeUndefined()
  })

  it('sanitizes ANSI escape sequences, control characters, and max lengths', () => {
    expect(sanitizeField('\u001b[31mBonjour\u001b[0m\n\t le   monde', 50)).toBe('Bonjour le monde')
    expect(sanitizeField('abcdef', 3)).toBe('abc')
    expect(sanitizeField(12345, 20)).toBe('')
  })

  it('increments exhibit likes and aggregates room/total/top rankings', () => {
    expect(getTotalLikes()).toBe(0)
    const missing = likeExhibit('id-qui-nexiste-pas')
    expect(missing.ok).toBe(false)

    const target = rooms[0]!.walls[0].exhibits[0]!.id
    const r1 = likeExhibit(target)
    const r2 = likeExhibit(target)
    expect(r1.ok && r1.likes).toBe(1)
    expect(r2.ok && r2.likes).toBe(2)
    expect(getExhibitLikes(target)).toBe(2)
    expect(getRoomLikes(rooms[0]!.id)).toBe(2)
    expect(getTotalLikes()).toBe(2)

    const top = getTopExhibits(3)
    expect(top).toHaveLength(3)
    expect(top[0]!.exhibit.id).toBe(target)
    expect(top[0]!.likes).toBe(2)
  })

  it('adds guestbook entries from terminal and web and rejects empty messages', () => {
    const bad = addGuestbookEntry('Ada', '   ', 'terminal')
    expect(bad.ok).toBe(false)

    const ok1 = addGuestbookEntry('', 'Visite géniale en curl !', 'terminal')
    expect(ok1.ok).toBe(true)
    if (ok1.ok) {
      expect(ok1.entry.author).toBe('Visiteur anonyme')
      expect(ok1.entry.source).toBe('terminal')
    }

    const ok2 = addGuestbookEntry('Grace', 'Super musée 3D', 'web')
    expect(ok2.ok).toBe(true)
    const snapshot = getMuseumState()
    expect(snapshot.guestbook[0]!.author).toBe('Grace')
    expect(snapshot.guestbook[0]!.source).toBe('web')
    expect(snapshot.guestbook[1]!.source).toBe('terminal')
  })

  it('persists state to disk and gracefully recovers from corrupted files', () => {
    const dir = mkdtempSync(join(tmpdir(), 'agora-state-'))
    const file = join(dir, 'state.json')
    try {
      resetMuseumState(file)
      const target = rooms[0]!.walls[0].exhibits[0]!.id
      likeExhibit(target)
      addGuestbookEntry('Jury', 'Persisté sur disque', 'terminal')

      // Reload from disk in fresh memory state
      resetMuseumState(file)
      expect(getExhibitLikes(target)).toBe(1)
      expect(getMuseumState().guestbook[0]!.author).toBe('Jury')

      // Corrupted JSON file falls back cleanly without throwing
      writeFileSync(file, '{not-valid-json', 'utf8')
      resetMuseumState(file)
      expect(getTotalLikes()).toBe(0)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})
