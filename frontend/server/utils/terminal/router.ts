import { addGuestbookEntry, getMuseumState, likeExhibit } from '../museumState'
import {
  renderExhibit,
  renderGuestbook,
  renderHall,
  renderHome,
  renderNotFound,
  renderRoom,
  renderTourFrames,
} from './screens'

export interface TerminalRequest {
  method: string
  pathname: string
  query?: Record<string, string | undefined>
  payload?: Record<string, string>
  baseUrl: string
}

export interface TerminalResponse {
  status: number
  body?: string
  streamFrames?: string[]
  delayMs?: number
}

const SKIP_PREFIXES = ['/api/', '/_nuxt/', '/__nuxt', '/models/', '/textures/', '/memes/', '/favicon.ico', '/robots.txt']
const STATIC_EXT_PATTERN = /\.(js|mjs|css|map|png|jpg|jpeg|webp|gif|svg|ico|glb|gltf|fbx|hdr|woff2?|json|mp3|wav|ogg|txt|pdf)$/i

export function shouldInterceptPath(pathname: string): boolean {
  if (SKIP_PREFIXES.some((prefix) => pathname.startsWith(prefix))) return false
  if (STATIC_EXT_PATTERN.test(pathname)) return false
  return true
}

function safeDecodeSegment(segment: string): string {
  try {
    return decodeURIComponent(segment)
  } catch {
    return segment
  }
}

function normalizePath(rawPath: string): string {
  const clean = rawPath.split('?')[0] ?? '/'
  if (clean.length > 1 && clean.endsWith('/')) return clean.slice(0, -1)
  return clean || '/'
}

function handleLikeAction(baseUrl: string, exhibitId: string): TerminalResponse {
  const result = likeExhibit(exhibitId)
  if (!result.ok) {
    return { status: 404, body: renderNotFound(baseUrl, `/oeuvre/${exhibitId}`) }
  }
  const flash = `Coup de cœur enregistré ! (${result.likes} ♥ — visible sur le terminal et le site web)`
  return renderExhibit(baseUrl, exhibitId, result.state, flash)
}

function handleGuestbookPost(baseUrl: string, payload: Record<string, string>): TerminalResponse {
  const targetExhibit = payload.oeuvre || payload.exhibit || payload.exhibitId
  if (targetExhibit) {
    const likeRes = likeExhibit(targetExhibit.trim())
    if (!likeRes.ok) {
      return { status: 404, body: renderGuestbook(baseUrl, getMuseumState(), likeRes.error, true) }
    }
    return {
      status: 200,
      body: renderGuestbook(
        baseUrl,
        likeRes.state,
        `Coup de cœur ajouté à "${likeRes.exhibitId}" (${likeRes.likes} ♥, synchronisé avec le web).`,
      ),
    }
  }

  const res = addGuestbookEntry(payload.nom ?? payload.author ?? payload.name, payload.message ?? payload.msg, 'terminal')
  if (!res.ok) {
    return { status: 400, body: renderGuestbook(baseUrl, getMuseumState(), res.error, true) }
  }
  return {
    status: 201,
    body: renderGuestbook(
      baseUrl,
      res.state,
      `Merci ${res.entry.author} ! Message ajouté au livre d'or (visible aussi sur le web).`,
    ),
  }
}

export function routeTerminalRequest(req: TerminalRequest): TerminalResponse {
  const method = req.method.toUpperCase()
  const path = normalizePath(req.pathname)
  const payload = req.payload ?? {}
  const state = getMuseumState()

  if (path === '/' || path === '/accueil' || path === '/aide' || path === '/help') {
    return { status: 200, body: renderHome(req.baseUrl, state) }
  }

  if (path === '/hall' || path === '/galerie' || path === '/salles') {
    return { status: 200, body: renderHall(req.baseUrl, state) }
  }

  if (path === '/livre-dor' || path === '/guestbook' || path === '/palmares') {
    if (method === 'POST') {
      return handleGuestbookPost(req.baseUrl, payload)
    }
    return { status: 200, body: renderGuestbook(req.baseUrl, state) }
  }

  if (path === '/visite' || path === '/tour' || path === '/animation') {
    const frames = renderTourFrames(req.baseUrl, state)
    if (req.query?.static === '1') {
      return { status: 200, body: frames[frames.length - 1] }
    }
    return { status: 200, streamFrames: frames, delayMs: 320 }
  }

  const roomMatch = /^\/salles?\/([^/]+)$/.exec(path)
  if (roomMatch) {
    return renderRoom(req.baseUrl, safeDecodeSegment(roomMatch[1]!), state)
  }

  const likeMatch = /^\/(?:oeuvres?|objets?)\/([^/]+)\/(?:aimer|like|vote)$/.exec(path)
  if (likeMatch) {
    return handleLikeAction(req.baseUrl, safeDecodeSegment(likeMatch[1]!))
  }

  const exhibitMatch = /^\/(?:oeuvres?|objets?)\/([^/]+)$/.exec(path)
  if (exhibitMatch) {
    const id = safeDecodeSegment(exhibitMatch[1]!)
    if (method === 'POST') {
      return handleLikeAction(req.baseUrl, id)
    }
    return renderExhibit(req.baseUrl, id, state)
  }

  return { status: 404, body: renderNotFound(req.baseUrl, path) }
}
