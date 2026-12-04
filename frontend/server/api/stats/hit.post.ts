import { defineEventHandler, readBody, setResponseStatus } from 'h3'
import { getStatsDb, recordPageView } from '../../utils/audience'

// Reçoit une page vue envoyée par le navigateur (navigator.sendBeacon). Seul le chemin est lu :
// ni IP, ni User-Agent, ni Referer, ni cookie ne sont exploités ou stockés.
export default defineEventHandler(async (event) => {
  const body = await readBody<unknown>(event).catch(() => undefined)
  const parsed = typeof body === 'string' ? safeJson(body) : body
  const path = (parsed as { path?: unknown } | undefined)?.path
  await recordPageView(path, 'web', getStatsDb(event.context))
  setResponseStatus(event, 204)
  return null
})

function safeJson(raw: string): unknown {
  try {
    return JSON.parse(raw)
  } catch {
    return undefined
  }
}
