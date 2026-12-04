// Mesure d'audience « maison », exemptée de consentement (CNIL, art. 82 loi Informatique et Libertés) :
//  - aucun cookie, aucun identifiant, aucune empreinte navigateur ;
//  - aucune adresse IP, aucun User-Agent, aucun Referer enregistré ;
//  - seuls sont conservés : la page vue (parmi une liste fermée de routes), la source (web / terminal)
//    et l'horodatage ; les statistiques publiées sont agrégées ;
//  - purge automatique au-delà de 25 mois (plafond fixé par la CNIL pour les mesures exemptées).
// Stockage : base Cloudflare D1 (binding STATS_DB, juridiction UE) en production ;
// mémoire vive en développement / tests quand la base n'est pas liée.
import { findExhibit, findRoom } from '../../shared/data/rooms'

import type { AudienceSummary, HitSource } from '../../shared/types/audience'


/** Durée de conservation des pages vues : 25 mois. */
export const RETENTION_DAYS = 761
const RECENT_LIMIT = 30
const DAYS_SHOWN = 30
const OTHER_PATH = '/autre'

const STATIC_PATHS = new Set([
  '/',
  '/hall',
  '/stats',
  '/mentions-legales',
  '/politique-confidentialite',
  // Routes propres à l'interface terminal (curl)
  '/livre-dor',
  '/visite',
])
const TERMINAL_ALIASES: Record<string, string> = {
  '/accueil': '/', '/aide': '/', '/help': '/',
  '/galerie': '/hall', '/salles': '/hall',
  '/guestbook': '/livre-dor', '/palmares': '/livre-dor',
  '/tour': '/visite', '/animation': '/visite',
}

function decode(segment: string): string {
  try {
    return decodeURIComponent(segment)
  } catch {
    return segment
  }
}

/**
 * Ramène un chemin arbitraire à une route connue du site. Tout ce qui n'est pas reconnu devient
 * « /autre » : aucune saisie libre (et donc aucune donnée personnelle) ne peut entrer dans les statistiques.
 */
export function normalizeTrackedPath(raw: unknown): string {
  if (typeof raw !== 'string' || !raw.startsWith('/')) return OTHER_PATH
  let path = raw.split(/[?#]/)[0] ?? '/'
  if (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1)
  if (STATIC_PATHS.has(path)) return path
  const alias = TERMINAL_ALIASES[path]
  if (alias) return alias
  const room = /^\/salles?\/([^/]+)$/.exec(path)
  if (room && findRoom(decode(room[1]!))) return `/salle/${decode(room[1]!)}`
  const exhibit = /^\/(?:oeuvres?|objets?)\/([^/]+)(?:\/(?:aimer|like|vote))?$/.exec(path)
  if (exhibit && findExhibit(decode(exhibit[1]!))) return `/oeuvre/${decode(exhibit[1]!)}`
  return OTHER_PATH
}

// --- Stockage -------------------------------------------------------------------------------

/** Sous-ensemble de l'API Cloudflare D1 utilisé ici (évite une dépendance aux types Workers). */
export interface D1Like {
  prepare(sql: string): {
    bind(...values: unknown[]): {
      run(): Promise<unknown>
      all<T = Record<string, unknown>>(): Promise<{ results: T[] }>
      first<T = Record<string, unknown>>(): Promise<T | null>
    }
  }
}

interface Hit { path: string; source: HitSource; at: string }

interface Store {
  kind: AudienceSummary['storage']
  insert(hit: Hit, purgeBefore: string): Promise<void>
  summary(todayPrefix: string, since: string): Promise<Omit<AudienceSummary, 'storage' | 'generatedAt' | 'retentionDays'>>
}

let memoryHits: Hit[] = []

const memoryStore: Store = {
  kind: 'memory',
  async insert(hit, purgeBefore) {
    memoryHits = memoryHits.filter((h) => h.at >= purgeBefore)
    memoryHits.push(hit)
  },
  async summary(todayPrefix, since) {
    const byPage = new Map<string, number>()
    const byDay = new Map<string, number>()
    const bySource: Record<HitSource, number> = { web: 0, terminal: 0 }
    for (const h of memoryHits) {
      byPage.set(h.path, (byPage.get(h.path) ?? 0) + 1)
      bySource[h.source]++
      if (h.at >= since) byDay.set(h.at.slice(0, 10), (byDay.get(h.at.slice(0, 10)) ?? 0) + 1)
    }
    return {
      total: memoryHits.length,
      today: memoryHits.filter((h) => h.at.startsWith(todayPrefix)).length,
      bySource,
      byPage: [...byPage].map(([path, views]) => ({ path, views })).sort((a, b) => b.views - a.views || a.path.localeCompare(b.path)),
      byDay: [...byDay].map(([day, views]) => ({ day, views })).sort((a, b) => a.day.localeCompare(b.day)),
      recent: memoryHits.slice(-RECENT_LIMIT).reverse(),
    }
  },
}

const SCHEMA = [
  'CREATE TABLE IF NOT EXISTS page_views (id INTEGER PRIMARY KEY AUTOINCREMENT, path TEXT NOT NULL, source TEXT NOT NULL, at TEXT NOT NULL)',
  'CREATE INDEX IF NOT EXISTS idx_page_views_at ON page_views(at)',
]
const readyDbs = new WeakSet<object>()

function d1Store(db: D1Like): Store {
  const ensure = async () => {
    if (readyDbs.has(db)) return
    for (const sql of SCHEMA) await db.prepare(sql).bind().run()
    readyDbs.add(db)
  }
  return {
    kind: 'd1',
    async insert(hit, purgeBefore) {
      await ensure()
      await db.prepare('INSERT INTO page_views (path, source, at) VALUES (?, ?, ?)').bind(hit.path, hit.source, hit.at).run()
      // Purge glissante, peu coûteuse grâce à l'index sur « at ».
      await db.prepare('DELETE FROM page_views WHERE at < ?').bind(purgeBefore).run()
    },
    async summary(todayPrefix, since) {
      await ensure()
      const [totals, pages, days, recent] = await Promise.all([
        db.prepare(`SELECT COUNT(*) AS total,
                           SUM(CASE WHEN at LIKE ? THEN 1 ELSE 0 END) AS today,
                           SUM(CASE WHEN source = 'web' THEN 1 ELSE 0 END) AS web,
                           SUM(CASE WHEN source = 'terminal' THEN 1 ELSE 0 END) AS terminal
                    FROM page_views`).bind(`${todayPrefix}%`).first<{ total: number; today: number | null; web: number | null; terminal: number | null }>(),
        db.prepare('SELECT path, COUNT(*) AS views FROM page_views GROUP BY path ORDER BY views DESC, path').bind().all<{ path: string; views: number }>(),
        db.prepare('SELECT substr(at, 1, 10) AS day, COUNT(*) AS views FROM page_views WHERE at >= ? GROUP BY day ORDER BY day').bind(since).all<{ day: string; views: number }>(),
        db.prepare('SELECT path, source, at FROM page_views ORDER BY id DESC LIMIT ?').bind(RECENT_LIMIT).all<Hit>(),
      ])
      return {
        total: totals?.total ?? 0,
        today: totals?.today ?? 0,
        bySource: { web: totals?.web ?? 0, terminal: totals?.terminal ?? 0 },
        byPage: pages.results,
        byDay: days.results,
        recent: recent.results,
      }
    },
  }
}

/** Récupère la base D1 liée au Worker (binding STATS_DB), si elle existe. */
export function getStatsDb(context: unknown): D1Like | undefined {
  const env = (context as { cloudflare?: { env?: Record<string, unknown> } } | undefined)?.cloudflare?.env
  const db = env?.STATS_DB as D1Like | undefined
  return db && typeof db.prepare === 'function' ? db : undefined
}

function storeFor(db?: D1Like): Store {
  return db ? d1Store(db) : memoryStore
}

const DAY_MS = 86_400_000

export async function recordPageView(rawPath: unknown, source: HitSource, db?: D1Like, now = new Date()): Promise<string> {
  const path = normalizeTrackedPath(rawPath)
  const at = new Date(Math.floor(now.getTime() / 1000) * 1000).toISOString() // précision : la seconde
  const purgeBefore = new Date(now.getTime() - RETENTION_DAYS * DAY_MS).toISOString()
  await storeFor(db).insert({ path, source, at }, purgeBefore)
  return path
}

export async function getAudienceSummary(db?: D1Like, now = new Date()): Promise<AudienceSummary> {
  const store = storeFor(db)
  const todayPrefix = now.toISOString().slice(0, 10)
  const since = new Date(now.getTime() - (DAYS_SHOWN - 1) * DAY_MS).toISOString().slice(0, 10)
  return {
    storage: store.kind,
    generatedAt: now.toISOString(),
    retentionDays: RETENTION_DAYS,
    ...(await store.summary(todayPrefix, since)),
  }
}

export function resetMemoryAudience() {
  memoryHits = []
}
