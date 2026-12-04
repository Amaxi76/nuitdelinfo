import type { H3Event } from 'h3'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getAllExhibits } from '../shared/data/rooms'
import { resetMuseumState } from '../server/utils/museumState'

import stateHandler from '../server/api/museum/state.get'
import likeHandler from '../server/api/museum/like.post'
import guestbookHandler from '../server/api/museum/guestbook.post'
import terminalMiddleware from '../server/middleware/terminal'

interface MockEventState {
  url: string
  method: string
  headers: Record<string, string>
  query: Record<string, string>
  body: unknown
  rawBody: string
  status: number
  responseHeaders: Record<string, string>
  stream?: ReadableStream
}

vi.mock('h3', () => ({
  defineEventHandler: <T>(fn: T) => fn,
  createError: (opts: { statusCode: number; statusMessage: string }) => {
    const err = new Error(opts.statusMessage) as Error & { statusCode: number }
    err.statusCode = opts.statusCode
    return err
  },
  getRequestURL: (e: MockEventState) => new URL(e.url),
  getHeaders: (e: MockEventState) => e.headers,
  getQuery: (e: MockEventState) => e.query,
  readBody: async (e: MockEventState) => e.body,
  readRawBody: async (e: MockEventState) => e.rawBody,
  setResponseStatus: (e: MockEventState, code: number) => {
    e.status = code
  },
  setResponseHeader: (e: MockEventState, name: string, value: string) => {
    e.responseHeaders[name] = value
  },
  sendStream: (e: MockEventState, stream: ReadableStream) => {
    e.stream = stream
    return stream
  },
}))

function createEvent(overrides: Partial<MockEventState> = {}): MockEventState {
  return {
    url: 'https://musee-agora.fr/',
    method: 'GET',
    headers: { 'user-agent': 'curl/8.5.0', accept: '*/*', host: 'musee-agora.fr' },
    query: {},
    body: {},
    rawBody: '',
    status: 200,
    responseHeaders: {},
    ...overrides,
  }
}

describe('Nitro API endpoints and terminal middleware', () => {
  beforeEach(() => {
    resetMuseumState(null)
  })

  it('serves state, increments likes, and appends guestbook entries via API handlers', async () => {
    const initial = await stateHandler(createEvent() as unknown as H3Event)
    expect(initial.totalLikes).toBe(0)
    expect(initial.top).toHaveLength(5)

    const validId = getAllExhibits()[0]!.exhibit.id
    const liked = await likeHandler(createEvent({ method: 'POST', body: { exhibitId: validId } }) as unknown as H3Event)
    expect(liked.likes).toBe(1)
    expect(liked.totalLikes).toBe(1)

    await expect(
      likeHandler(createEvent({ method: 'POST', body: { exhibitId: 'inexistant' } }) as unknown as H3Event),
    ).rejects.toThrow()

    const signed = await guestbookHandler(
      createEvent({ method: 'POST', body: { author: 'Marie', message: 'Magnifique' } }) as unknown as H3Event,
    )
    expect(signed.entry.author).toBe('Marie')
    expect(signed.entry.source).toBe('web')

    await expect(
      guestbookHandler(createEvent({ method: 'POST', body: { author: 'Marie', message: '' } }) as unknown as H3Event),
    ).rejects.toThrow()
  })

  it('lets browser requests and API paths pass through middleware untouched', async () => {
    const apiEvent = createEvent({ url: 'https://musee-agora.fr/api/museum/state' })
    expect(await terminalMiddleware(apiEvent as unknown as H3Event)).toBeUndefined()

    const browserEvent = createEvent({
      headers: { 'user-agent': 'Mozilla/5.0 Chrome/125.0', accept: 'text/html', host: 'musee-agora.fr' },
    })
    expect(await terminalMiddleware(browserEvent as unknown as H3Event)).toBeUndefined()
  })

  it('handles GET, POST form bodies, and streaming /visite in terminal middleware', async () => {
    const homeEvent = createEvent({ url: 'https://musee-agora.fr/' })
    const homeBody = await terminalMiddleware(homeEvent as unknown as H3Event)
    expect(homeEvent.status).toBe(200)
    expect(homeEvent.responseHeaders['Content-Type']).toBe('text/plain; charset=utf-8')
    expect(typeof homeBody).toBe('string')

    const postEvent = createEvent({
      url: 'https://musee-agora.fr/livre-dor',
      method: 'POST',
      headers: {
        'user-agent': 'curl/8.5.0',
        'content-type': 'application/x-www-form-urlencoded',
        host: 'musee-agora.fr',
      },
      rawBody: 'nom=Ada&message=Test+middleware',
    })
    const postBody = await terminalMiddleware(postEvent as unknown as H3Event)
    expect(postEvent.status).toBe(201)
    expect(String(postBody)).toContain('Ada')

    const staticTourEvent = createEvent({ url: 'https://musee-agora.fr/visite', query: { static: '1' } })
    const staticTourBody = await terminalMiddleware(staticTourEvent as unknown as H3Event)
    expect(staticTourEvent.status).toBe(200)
    expect(typeof staticTourBody).toBe('string')

    vi.useFakeTimers()
    const streamEvent = createEvent({ url: 'https://musee-agora.fr/visite' })
    const stream = (await terminalMiddleware(streamEvent as unknown as H3Event)) as ReadableStream<Uint8Array>
    expect(stream).toBeInstanceOf(ReadableStream)

    const reader = stream.getReader()
    const chunks: Uint8Array[] = []
    const reading = (async () => {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        chunks.push(value)
      }
    })()
    await vi.runAllTimersAsync()
    await reading
    vi.useRealTimers()
    expect(chunks.length).toBeGreaterThan(5)
  })

  it('loads and parses the Decathlon sports catalogue via filesystem fallback', async () => {
    const g = globalThis as unknown as { defineEventHandler?: <T>(fn: T) => T }
    const prev = g.defineEventHandler
    g.defineEventHandler = <T>(fn: T) => fn
    try {
      const mod = await import('../server/api/decathlon.get')
      const handler = mod.default as unknown as () => Promise<{
        products: unknown[]
        categories: string[]
        sports: string[]
        brands: string[]
      }>
      const catalog = await handler()
      expect(catalog.products.length).toBeGreaterThan(0)
      expect(catalog.categories.length).toBeGreaterThan(0)
      expect(catalog.brands.length).toBeGreaterThan(0)
    } finally {
      g.defineEventHandler = prev
    }
  })
})
