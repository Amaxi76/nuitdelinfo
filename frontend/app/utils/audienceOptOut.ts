// Droit d'opposition à la mesure d'audience. C'est le SEUL élément jamais écrit dans le stockage
// du navigateur par le site, et uniquement si le visiteur clique sur « Ne plus être compté ».
// Il est strictement nécessaire pour respecter son choix (exempté de consentement, art. 82 LIL).
export const AUDIENCE_OPTOUT_KEY = 'musee-agora:audience-optout'

export function isAudienceOptedOut(): boolean {
  try {
    return globalThis.localStorage?.getItem(AUDIENCE_OPTOUT_KEY) === '1'
  } catch {
    return false
  }
}

export function setAudienceOptOut(optOut: boolean) {
  try {
    if (optOut) globalThis.localStorage?.setItem(AUDIENCE_OPTOUT_KEY, '1')
    else globalThis.localStorage?.removeItem(AUDIENCE_OPTOUT_KEY)
  } catch {
    // Stockage indisponible (navigation privée stricte) : rien à faire.
  }
}
