import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { findExhibit, getAllExhibits, type Exhibit, type Room } from '../../shared/data/rooms'

export type EntrySource = 'terminal' | 'web'

export interface GuestbookEntry {
  id: number
  author: string
  message: string
  source: EntrySource
  createdAt: string
}

export interface MuseumStateSnapshot {
  likes: Record<string, number>
  guestbook: GuestbookEntry[]
}

export interface RankedExhibit {
  exhibit: Exhibit
  room: Room
  likes: number
}

const MAX_GUESTBOOK_ENTRIES = 50
const MAX_AUTHOR_LEN = 28
const MAX_MESSAGE_LEN = 160

const DEFAULT_GUESTBOOK: GuestbookEntry[] = [
  {
    id: 1,
    author: 'Le Conservateur',
    message: "Bienvenue au Nexus Museum ! Laissez une trace depuis le web ou curl.",
    source: 'terminal',
    createdAt: '2026-12-04T00:00:00.000Z',
  },
]

let storageFile: string | null = resolve(process.cwd(), '.data/museum-state.json')
let initialized = false
let nextId = 2
let state: MuseumStateSnapshot = {
  likes: {},
  guestbook: [...DEFAULT_GUESTBOOK],
}

export function sanitizeField(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return ''
  // Remove ANSI escape sequences and ASCII control chars so user input cannot break terminal layout
  // eslint-disable-next-line no-control-regex -- matching control characters is the point
  const withoutAnsi = raw.replace(/\u001b\[[0-9;?]*[ -/]*[@-~]/g, '')
  const cleaned = withoutAnsi
    // eslint-disable-next-line no-control-regex -- matching control characters is the point
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return cleaned.slice(0, maxLen)
}

function loadFromDisk() {
  if (initialized) return
  initialized = true
  if (!storageFile || !existsSync(storageFile)) return
  try {
    const parsed = JSON.parse(readFileSync(storageFile, 'utf8')) as Partial<MuseumStateSnapshot>
    if (parsed.likes && typeof parsed.likes === 'object') {
      const validLikes: Record<string, number> = {}
      for (const [key, val] of Object.entries(parsed.likes)) {
        if (typeof val === 'number' && Number.isFinite(val) && val > 0 && findExhibit(key)) {
          validLikes[key] = Math.floor(val)
        }
      }
      state.likes = validLikes
    }
    if (Array.isArray(parsed.guestbook) && parsed.guestbook.length > 0) {
      const validEntries = parsed.guestbook
        .filter((e): e is GuestbookEntry => Boolean(e && typeof e.author === 'string' && typeof e.message === 'string'))
        .slice(0, MAX_GUESTBOOK_ENTRIES)
      if (validEntries.length > 0) {
        state.guestbook = validEntries
        nextId = Math.max(...validEntries.map((e) => e.id), 1) + 1
      }
    }
  } catch {
    // Ignore corrupted persistence file and keep clean in-memory defaults
  }
}

function saveToDisk() {
  if (!storageFile) return
  try {
    mkdirSync(dirname(storageFile), { recursive: true })
    writeFileSync(storageFile, JSON.stringify(state, null, 2), 'utf8')
  } catch {
    // Graceful fallback to in-memory state on read-only filesystems
  }
}

export function getMuseumState(): MuseumStateSnapshot {
  loadFromDisk()
  return {
    likes: { ...state.likes },
    guestbook: state.guestbook.map((entry) => ({ ...entry })),
  }
}

export function getExhibitLikes(exhibitId: string, snapshot?: MuseumStateSnapshot): number {
  const s = snapshot ?? getMuseumState()
  return s.likes[exhibitId] ?? 0
}

export function getRoomLikes(roomId: string, snapshot?: MuseumStateSnapshot): number {
  const s = snapshot ?? getMuseumState()
  let total = 0
  for (const item of getAllExhibits()) {
    if (item.room.id === roomId) {
      total += s.likes[item.exhibit.id] ?? 0
    }
  }
  return total
}

export function getTotalLikes(snapshot?: MuseumStateSnapshot): number {
  const s = snapshot ?? getMuseumState()
  return Object.values(s.likes).reduce((sum, count) => sum + count, 0)
}

export function getTopExhibits(limit = 5, snapshot?: MuseumStateSnapshot): RankedExhibit[] {
  const s = snapshot ?? getMuseumState()
  return getAllExhibits()
    .map(({ exhibit, room }) => ({
      exhibit,
      room,
      likes: s.likes[exhibit.id] ?? 0,
    }))
    .sort((a, b) => b.likes - a.likes || a.exhibit.name.localeCompare(b.exhibit.name, 'fr'))
    .slice(0, limit)
}

export function likeExhibit(exhibitId: string): { ok: true; exhibitId: string; likes: number; state: MuseumStateSnapshot } | { ok: false; error: string } {
  loadFromDisk()
  const found = findExhibit(exhibitId)
  if (!found) {
    return { ok: false, error: `Œuvre introuvable : "${exhibitId}"` }
  }
  const updated = (state.likes[exhibitId] ?? 0) + 1
  state.likes[exhibitId] = updated
  saveToDisk()
  return { ok: true, exhibitId, likes: updated, state: getMuseumState() }
}

export function addGuestbookEntry(
  rawAuthor: unknown,
  rawMessage: unknown,
  source: EntrySource,
): { ok: true; entry: GuestbookEntry; state: MuseumStateSnapshot } | { ok: false; error: string } {
  loadFromDisk()
  const author = sanitizeField(rawAuthor, MAX_AUTHOR_LEN) || 'Visiteur anonyme'
  const message = sanitizeField(rawMessage, MAX_MESSAGE_LEN)
  if (!message) {
    return { ok: false, error: 'Le champ "message" est requis (ex: nom=Ada&message=Superbe).' }
  }
  const entry: GuestbookEntry = {
    id: nextId++,
    author,
    message,
    source,
    createdAt: new Date().toISOString(),
  }
  state.guestbook = [entry, ...state.guestbook].slice(0, MAX_GUESTBOOK_ENTRIES)
  saveToDisk()
  return { ok: true, entry, state: getMuseumState() }
}

export function resetMuseumState(customPath: string | null = null) {
  storageFile = customPath
  initialized = false
  nextId = 2
  state = {
    likes: {},
    guestbook: [...DEFAULT_GUESTBOOK],
  }
}
