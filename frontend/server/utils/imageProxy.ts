// Les visuels produits Decathlon sont servis via notre propre domaine : le navigateur du
// visiteur ne contacte jamais le CDN de Decathlon (pas de fuite d'adresse IP, pas de cookie tiers).
export const ALLOWED_IMAGE_HOSTS = ['contents.mediadecathlon.com']

export function isProxiableImage(raw: string): boolean {
  try {
    const u = new URL(raw)
    return u.protocol === 'https:' && ALLOWED_IMAGE_HOSTS.includes(u.hostname)
  } catch {
    return false
  }
}

export function proxiedImageUrl(raw: string | undefined): string | undefined {
  if (!raw) return undefined
  return isProxiableImage(raw) ? `/api/decathlon-image?src=${encodeURIComponent(raw)}` : undefined
}
