import { beforeEach, describe, expect, it } from 'vitest'
import { getAllExhibits, rooms } from '../shared/data/rooms'
import { getMuseumState, resetMuseumState } from '../server/utils/museumState'
import {
  COLS,
  detectTerminalClient,
  formatShellCommand,
  parseRequestPayload,
  resolveBaseUrl,
  stripAnsi,
  visibleWidth,
} from '../server/utils/terminal/ansi'
import { routeTerminalRequest, shouldInterceptPath } from '../server/utils/terminal/router'

const BASE_URL = 'https://musee-agora.fr'
const LONG_BASE_URL = 'https://nuitdelinfo26.romitou.workers.dev'
const HTML_TAG_RE = /<(?:!doctype|html|head|body|div|span|p|a|h[1-6]|script|style|table|tr|td)\b/i

function assertTerminalLayout(output: string) {
  expect(output.length).toBeGreaterThan(0)
  const plain = stripAnsi(output)
  expect(HTML_TAG_RE.test(plain)).toBe(false)
  for (const line of output.split('\n')) {
    expect(visibleWidth(line)).toBeLessThanOrEqual(COLS)
  }
}

describe('Terminal HTTP detection, parsing, and 80-column screens (curl-moi ça)', () => {
  beforeEach(() => {
    resetMuseumState(null)
  })

  it('distinguishes curl/CLI clients from web browsers', () => {
    expect(detectTerminalClient('curl/8.5.0', '*/*')).toBe(true)
    expect(detectTerminalClient('Wget/1.21.4', '*/*')).toBe(true)
    expect(detectTerminalClient('HTTPie/3.2.2', '*/*')).toBe(true)
    expect(detectTerminalClient('', 'text/plain')).toBe(true)
    expect(detectTerminalClient(undefined, undefined)).toBe(true)

    expect(
      detectTerminalClient(
        'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/125.0.0.0 Safari/537.36',
        'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      ),
    ).toBe(false)
    expect(detectTerminalClient('Mozilla/5.0 Firefox/126.0', 'text/html')).toBe(false)
  })

  it('skips API, Nuxt internals, and static assets from terminal interception', () => {
    expect(shouldInterceptPath('/')).toBe(true)
    expect(shouldInterceptPath('/hall')).toBe(true)
    expect(shouldInterceptPath('/salle/automobile')).toBe(true)
    expect(shouldInterceptPath('/oeuvre/delorean/aimer')).toBe(true)
    expect(shouldInterceptPath('/api/museum/state')).toBe(false)
    expect(shouldInterceptPath('/_nuxt/entry.js')).toBe(false)
    expect(shouldInterceptPath('/models/voitures/flying_car.glb')).toBe(false)
    expect(shouldInterceptPath('/textures/sport/mbappe.jpg')).toBe(false)
    expect(shouldInterceptPath('/memes/sons/sound.mp3')).toBe(false)
    expect(shouldInterceptPath('/favicon.ico')).toBe(false)
  })

  it('resolves base URL and parses form-urlencoded and JSON bodies', () => {
    expect(resolveBaseUrl({ host: 'localhost:3000' })).toBe('http://localhost:3000')
    expect(resolveBaseUrl({ host: 'agora.example.fr', 'x-forwarded-proto': 'https' })).toBe('https://agora.example.fr')
    expect(resolveBaseUrl({})).toBe('https://musee-agora.example')

    expect(parseRequestPayload('nom=Othila&message=Super+terminal', 'application/x-www-form-urlencoded')).toEqual({
      nom: 'Othila',
      message: 'Super terminal',
    })
    expect(parseRequestPayload('{"nom":"Ada","count":2}', 'application/json')).toEqual({
      nom: 'Ada',
      count: '2',
    })
    expect(parseRequestPayload('{broken', 'application/json')).toEqual({})
    expect(parseRequestPayload('')).toEqual({})
  })

  it('renders the home screen and grand hall strictly within 80 columns and without HTML', () => {
    const home = routeTerminalRequest({ method: 'GET', pathname: '/', baseUrl: BASE_URL })
    expect(home.status).toBe(200)
    assertTerminalLayout(home.body!)
    expect(stripAnsi(home.body!)).toContain("MUSÉE DE L'AGORA")
    expect(stripAnsi(home.body!)).toContain('/hall')
    expect(stripAnsi(home.body!)).toContain('/livre-dor')

    const hall = routeTerminalRequest({ method: 'GET', pathname: '/hall', baseUrl: BASE_URL })
    expect(hall.status).toBe(200)
    assertTerminalLayout(hall.body!)
    for (const room of rooms) {
      expect(stripAnsi(hall.body!)).toContain(room.id)
    }
  })

  it('renders every thematic room and every exhibit sheet strictly within 80 columns', () => {
    for (const room of rooms) {
      const res = routeTerminalRequest({ method: 'GET', pathname: `/salle/${room.id}`, baseUrl: BASE_URL })
      expect(res.status).toBe(200)
      assertTerminalLayout(res.body!)
      if (room.walls) {
        expect(stripAnsi(res.body!)).toContain(room.walls[0].exhibits[0]!.id)
      } else {
        expect(stripAnsi(res.body!)).toContain('EXPERIENCE INTERACTIVE SPECIALE')
      }
    }

    for (const { exhibit } of getAllExhibits()) {
      const res = routeTerminalRequest({ method: 'GET', pathname: `/oeuvre/${exhibit.id}`, baseUrl: BASE_URL })
      expect(res.status).toBe(200)
      assertTerminalLayout(res.body!)
      expect(stripAnsi(res.body!).toUpperCase()).toContain(exhibit.name.slice(0, 12).toUpperCase())
    }
  })

  it('handles shared interactive actions (like & guestbook) visible in both terminal and state', () => {
    const exhibitId = getAllExhibits()[0]!.exhibit.id

    const vote = routeTerminalRequest({ method: 'POST', pathname: `/oeuvre/${exhibitId}/aimer`, baseUrl: BASE_URL })
    expect(vote.status).toBe(200)
    assertTerminalLayout(vote.body!)
    expect(stripAnsi(vote.body!)).toContain('1 ♥')
    expect(getMuseumState().likes[exhibitId]).toBe(1)

    // Also supports POST directly on /oeuvre/<id>
    const vote2 = routeTerminalRequest({ method: 'POST', pathname: `/oeuvre/${exhibitId}`, baseUrl: BASE_URL })
    expect(vote2.status).toBe(200)
    expect(getMuseumState().likes[exhibitId]).toBe(2)

    // Guestbook signature via POST /livre-dor
    const sign = routeTerminalRequest({
      method: 'POST',
      pathname: '/livre-dor',
      payload: { nom: 'Jury Othila', message: 'Très propre sur 80 colonnes !' },
      baseUrl: BASE_URL,
    })
    expect(sign.status).toBe(201)
    assertTerminalLayout(sign.body!)
    expect(stripAnsi(sign.body!)).toContain('Jury Othila')
    expect(stripAnsi(sign.body!)).toContain('[CLI]')
    expect(getMuseumState().guestbook[0]!.author).toBe('Jury Othila')

    // Vote via POST /palmares payload
    const votePalmares = routeTerminalRequest({
      method: 'POST',
      pathname: '/palmares',
      payload: { oeuvre: exhibitId },
      baseUrl: BASE_URL,
    })
    expect(votePalmares.status).toBe(200)
    expect(getMuseumState().likes[exhibitId]).toBe(3)

    // Validation error on empty guestbook message
    const badSign = routeTerminalRequest({
      method: 'POST',
      pathname: '/livre-dor',
      payload: { nom: 'Test', message: '' },
      baseUrl: BASE_URL,
    })
    expect(badSign.status).toBe(400)
    assertTerminalLayout(badSign.body!)
  })

  it('produces animated tour frames under 10s total duration and clean 404 screens', () => {
    const tour = routeTerminalRequest({ method: 'GET', pathname: '/visite', baseUrl: BASE_URL })
    expect(tour.status).toBe(200)
    expect(tour.streamFrames!.length).toBe(rooms.length + 4)
    expect(tour.streamFrames!.length * tour.delayMs!).toBeLessThan(8000)
    for (const frame of tour.streamFrames!) {
      assertTerminalLayout(frame)
    }

    const staticTour = routeTerminalRequest({
      method: 'GET',
      pathname: '/visite',
      query: { static: '1' },
      baseUrl: BASE_URL,
    })
    expect(staticTour.status).toBe(200)
    assertTerminalLayout(staticTour.body!)

    const notFound = routeTerminalRequest({ method: 'GET', pathname: '/inexistant', baseUrl: BASE_URL })
    expect(notFound.status).toBe(404)
    assertTerminalLayout(notFound.body!)

    const badRoom = routeTerminalRequest({ method: 'GET', pathname: '/salle/introuvable', baseUrl: BASE_URL })
    expect(badRoom.status).toBe(404)
    assertTerminalLayout(badRoom.body!)

    const badExhibit = routeTerminalRequest({ method: 'POST', pathname: '/oeuvre/introuvable/aimer', baseUrl: BASE_URL })
    expect(badExhibit.status).toBe(404)
    assertTerminalLayout(badExhibit.body!)

    const malformed = routeTerminalRequest({ method: 'GET', pathname: '/salle/%ZZ', baseUrl: BASE_URL })
    expect(malformed.status).toBe(404)
    assertTerminalLayout(malformed.body!)
  })

  it('never truncates full URIs on any screen even with long hostnames', () => {
    const home = routeTerminalRequest({ method: 'GET', pathname: '/', baseUrl: LONG_BASE_URL })
    assertTerminalLayout(home.body!)
    const homePlain = stripAnsi(home.body!)
    expect(homePlain).toContain(`${LONG_BASE_URL}/hall`)
    expect(homePlain).toContain(`${LONG_BASE_URL}/salle/automobile`)
    expect(homePlain).toContain(`${LONG_BASE_URL}/oeuvre/delorean`)
    expect(homePlain).toContain(`${LONG_BASE_URL}/livre-dor`)
    expect(homePlain).toContain(`${LONG_BASE_URL}/visite`)
    expect(homePlain).toContain(`${LONG_BASE_URL}/oeuvre/delorean/aimer`)

    const hall = routeTerminalRequest({ method: 'GET', pathname: '/hall', baseUrl: LONG_BASE_URL })
    assertTerminalLayout(hall.body!)
    const hallPlain = stripAnsi(hall.body!)
    expect(hallPlain).toContain(`${LONG_BASE_URL}/salle/<id>`)
    expect(hallPlain).toContain(`${LONG_BASE_URL}/livre-dor`)
    expect(hallPlain).toContain(`${LONG_BASE_URL}/`)
    expect(hallPlain).toContain('gourmandise')

    for (const room of rooms) {
      const res = routeTerminalRequest({ method: 'GET', pathname: `/salle/${room.id}`, baseUrl: LONG_BASE_URL })
      assertTerminalLayout(res.body!)
      const plain = stripAnsi(res.body!)
      if (room.walls) {
        const sampleId = room.walls[0].exhibits[0]!.id
        expect(plain).toContain(`${LONG_BASE_URL}/oeuvre/${sampleId}`)
        expect(plain).toContain(`${LONG_BASE_URL}/oeuvre/${sampleId}/aimer`)
      } else {
        expect(plain).toContain(`${LONG_BASE_URL}/salle/${room.id}`)
        expect(plain).toContain(`${LONG_BASE_URL}/livre-dor`)
      }
      expect(plain).toContain('/hall')
    }

    for (const { room, exhibit } of getAllExhibits()) {
      const res = routeTerminalRequest({ method: 'GET', pathname: `/oeuvre/${exhibit.id}`, baseUrl: LONG_BASE_URL })
      assertTerminalLayout(res.body!)
      const plain = stripAnsi(res.body!)
      expect(plain).toContain(`${LONG_BASE_URL}/oeuvre/${exhibit.id}/aimer`)
      expect(plain).toContain(`${LONG_BASE_URL}/salle/${room.id}`)
    }

    const guestbook = routeTerminalRequest({ method: 'GET', pathname: '/livre-dor', baseUrl: LONG_BASE_URL })
    assertTerminalLayout(guestbook.body!)
    const gbPlain = stripAnsi(guestbook.body!)
    expect(gbPlain).toContain(`${LONG_BASE_URL}/livre-dor`)
    expect(gbPlain).toContain(`${LONG_BASE_URL}/hall`)

    const notFound = routeTerminalRequest({ method: 'GET', pathname: '/inexistant', baseUrl: LONG_BASE_URL })
    assertTerminalLayout(notFound.body!)
    const nfPlain = stripAnsi(notFound.body!)
    expect(nfPlain).toContain(`${LONG_BASE_URL}/hall`)
    expect(nfPlain).toContain(`${LONG_BASE_URL}/livre-dor`)
    for (const room of rooms) {
      expect(nfPlain).toContain(room.id)
    }

    const tour = routeTerminalRequest({ method: 'GET', pathname: '/visite', baseUrl: LONG_BASE_URL })
    for (const frame of tour.streamFrames!) {
      assertTerminalLayout(frame)
    }
    const tourPlain = tour.streamFrames!.map(stripAnsi).join('\n')
    for (const room of rooms) {
      expect(tourPlain).toContain(`${LONG_BASE_URL}/salle/${room.id}`)
    }

    // formatShellCommand wraps long commands cleanly with backslash continuation without dropping characters
    const wrapped = formatShellCommand(
      `curl -d "nom=Jury&message=Bravo" ${LONG_BASE_URL}/livre-dor`,
      76,
      '  ',
    )
    expect(wrapped.length).toBe(2)
    expect(wrapped[0]!.endsWith(' \\')).toBe(true)
    expect(wrapped[1]!.trim()).toBe(`${LONG_BASE_URL}/livre-dor`)
    for (const line of wrapped) {
      expect(visibleWidth(line)).toBeLessThanOrEqual(76)
    }
  })
})
