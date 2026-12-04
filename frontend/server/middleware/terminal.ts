import { defineEventHandler, getHeaders, getQuery, getRequestURL, readRawBody, sendStream, setResponseHeader, setResponseStatus } from 'h3'
import { detectTerminalClient, parseRequestPayload, resolveBaseUrl } from '../utils/terminal/ansi'
import { routeTerminalRequest, shouldInterceptPath } from '../utils/terminal/router'
import { getStatsDb, recordPageView } from '../utils/audience'

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export default defineEventHandler(async (event) => {
  const url = getRequestURL(event)
  if (!shouldInterceptPath(url.pathname)) return

  const headers = getHeaders(event)
  if (!detectTerminalClient(headers['user-agent'], headers.accept)) return

  const method = (event.method || 'GET').toUpperCase()
  let payload: Record<string, string> = {}
  if (method === 'POST' || method === 'PUT') {
    const raw = (await readRawBody(event, 'utf8').catch(() => '')) ?? ''
    payload = parseRequestPayload(raw, headers['content-type'] ?? '')
  }

  const rawQuery = getQuery(event)
  const query: Record<string, string | undefined> = {}
  for (const [k, v] of Object.entries(rawQuery)) {
    if (typeof v === 'string') query[k] = v
  }

  const baseUrl = resolveBaseUrl(headers)
  const response = routeTerminalRequest({
    method,
    pathname: url.pathname,
    query,
    payload,
    baseUrl,
  })

  // Mesure d'audience anonyme : la page consultée en terminal compte comme une page vue « terminal ».
  await recordPageView(url.pathname, 'terminal', getStatsDb(event.context)).catch(() => undefined)

  setResponseStatus(event, response.status)
  setResponseHeader(event, 'Content-Type', 'text/plain; charset=utf-8')
  setResponseHeader(event, 'Vary', 'Accept, User-Agent')
  setResponseHeader(event, 'Cache-Control', 'no-store')

  if (response.streamFrames && response.streamFrames.length > 0) {
    const frames = response.streamFrames
    const delayMs = response.delayMs ?? 300
    const encoder = new TextEncoder()
    const stream = new ReadableStream({
      async start(controller) {
        try {
          for (let i = 0; i < frames.length; i++) {
            controller.enqueue(encoder.encode(frames[i]!))
            if (i < frames.length - 1) {
              await sleep(delayMs)
            }
          }
          controller.close()
        } catch {
          controller.close()
        }
      },
    })
    return sendStream(event, stream)
  }

  return response.body ?? ''
})
