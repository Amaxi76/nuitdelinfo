import { createError, defineEventHandler, getQuery, setResponseHeader } from 'h3'
import { isProxiableImage } from '../utils/imageProxy'

// Relais d'images côté serveur : la requête vers Decathlon part du Worker, sans cookie,
// sans en-tête du visiteur (ni IP, ni User-Agent, ni Referer).
export default defineEventHandler(async (event) => {
  const src = getQuery(event).src
  if (typeof src !== 'string' || !isProxiableImage(src)) {
    throw createError({ statusCode: 400, statusMessage: 'Image non autorisée' })
  }
  const upstream = await fetch(src, { headers: { accept: 'image/*' }, redirect: 'manual' }).catch(() => null)
  const type = upstream?.headers.get('content-type') ?? ''
  if (!upstream?.ok || !type.startsWith('image/')) {
    throw createError({ statusCode: 502, statusMessage: 'Image indisponible' })
  }
  setResponseHeader(event, 'Content-Type', type)
  setResponseHeader(event, 'Cache-Control', 'public, max-age=86400')
  return new Uint8Array(await upstream.arrayBuffer())
})
