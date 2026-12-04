import { beforeEach, describe, expect, it } from 'vitest'
import {
  getAudienceSummary,
  normalizeTrackedPath,
  recordPageView,
  resetMemoryAudience,
  RETENTION_DAYS,
} from '../server/utils/audience'
import { isProxiableImage, proxiedImageUrl } from '../server/utils/imageProxy'
import { rooms, getAllExhibits } from '../shared/data/rooms'

describe('normalizeTrackedPath', () => {
  it('keeps known site routes', () => {
    for (const p of ['/', '/hall', '/stats', '/mentions-legales', '/politique-confidentialite']) {
      expect(normalizeTrackedPath(p)).toBe(p)
    }
    expect(normalizeTrackedPath(`/salle/${rooms[0]!.id}`)).toBe(`/salle/${rooms[0]!.id}`)
  })

  it('strips query strings, fragments and trailing slashes', () => {
    expect(normalizeTrackedPath('/hall/?salle=sports#x')).toBe('/hall')
  })

  it('maps terminal aliases and exhibit pages to canonical paths', () => {
    const ex = getAllExhibits()[0]!.exhibit.id
    expect(normalizeTrackedPath('/galerie')).toBe('/hall')
    expect(normalizeTrackedPath('/aide')).toBe('/')
    expect(normalizeTrackedPath(`/salles/${rooms[0]!.id}`)).toBe(`/salle/${rooms[0]!.id}`)
    expect(normalizeTrackedPath(`/oeuvres/${ex}/aimer`)).toBe(`/oeuvre/${ex}`)
  })

  it('never lets free-form text into the stats', () => {
    expect(normalizeTrackedPath('/salle/jean.dupont@mail.fr')).toBe('/autre')
    expect(normalizeTrackedPath('/n-importe-quoi')).toBe('/autre')
    expect(normalizeTrackedPath('https://evil.example/')).toBe('/autre')
    expect(normalizeTrackedPath(42)).toBe('/autre')
    expect(normalizeTrackedPath(undefined)).toBe('/autre')
  })
})

describe('audience counter (memory store)', () => {
  beforeEach(() => resetMemoryAudience())

  it('aggregates page views by page, source and day, newest first', async () => {
    const now = new Date('2026-12-05T10:00:00.000Z')
    await recordPageView('/hall', 'web', undefined, new Date('2026-12-04T22:00:00.123Z'))
    await recordPageView('/hall', 'web', undefined, now)
    await recordPageView('/', 'terminal', undefined, now)
    const s = await getAudienceSummary(undefined, now)
    expect(s.storage).toBe('memory')
    expect(s.total).toBe(3)
    expect(s.today).toBe(2)
    expect(s.bySource).toEqual({ web: 2, terminal: 1 })
    expect(s.byPage[0]).toEqual({ path: '/hall', views: 2 })
    expect(s.byDay).toEqual([{ day: '2026-12-04', views: 1 }, { day: '2026-12-05', views: 2 }])
    expect(s.recent[0]).toEqual({ path: '/', source: 'terminal', at: '2026-12-05T10:00:00.000Z' })
    expect(s.recent[2]!.at).toBe('2026-12-04T22:00:00.000Z') // tronqué à la seconde
  })

  it('stores nothing but path, source and timestamp', async () => {
    await recordPageView('/hall', 'web')
    const s = await getAudienceSummary()
    expect(Object.keys(s.recent[0]!).sort()).toEqual(['at', 'path', 'source'])
  })

  it('purges page views older than the retention period', async () => {
    const now = new Date('2026-12-05T00:00:00Z')
    await recordPageView('/', 'web', undefined, new Date(now.getTime() - (RETENTION_DAYS + 1) * 86_400_000))
    await recordPageView('/hall', 'web', undefined, now)
    const s = await getAudienceSummary(undefined, now)
    expect(s.total).toBe(1)
    expect(s.recent[0]!.path).toBe('/hall')
  })
})

describe('image proxy', () => {
  it('only relays HTTPS images from the Decathlon CDN', () => {
    const ok = 'https://contents.mediadecathlon.com/p1/k$abc/picture.jpg'
    expect(isProxiableImage(ok)).toBe(true)
    expect(proxiedImageUrl(ok)).toBe(`/api/decathlon-image?src=${encodeURIComponent(ok)}`)
    expect(isProxiableImage('http://contents.mediadecathlon.com/x.jpg')).toBe(false)
    expect(isProxiableImage('https://evil.example/x.jpg')).toBe(false)
    expect(isProxiableImage('not a url')).toBe(false)
    expect(proxiedImageUrl(undefined)).toBeUndefined()
  })
})
