import type { FacadeKind } from '../../../shared/data/rooms'
import { ANSI, centerText, INNER, paint } from './ansi'

export const TEMPLE_ASCII: string[] = [
  '                           /\\                           ',
  '                       ___/  \\___                       ',
  '                  ____/   NEXUS  \\____                  ',
  '            _____/____________________\\_____            ',
  '           [================================]           ',
  '            ||  ||  ||   ╔════╗   ||  ||  ||            ',
  '            ||  ||  ||   ║ :: ║   ||  ||  ||            ',
  '            ||  ||  ||   ║ :: ║   ||  ||  ||            ',
  '          __||__||__||___║____║___||__||__||__          ',
  '         /____________________________________\\         ',
]

export interface ThemeVisual {
  color: string
  badge: string
  art: string[]
}

export const THEME_VISUALS: Record<FacadeKind, ThemeVisual> = {
  sports: {
    color: ANSI.amber,
    badge: 'OLYMPIE',
    art: [
      '         ( )  FLAMME OLYMPIQUE   ___    /\\   ___         ',
      '         \\|/      ( ( ) )       /   \\  /  \\ /   \\        ',
      '        ==+==     =======      |  O  || 1  |  O  |       ',
    ],
  },
  tech: {
    color: ANSI.cyan,
    badge: 'FUTUR',
    art: [
      '        ┌───┬───┬───┐   [ 01001010 · SILICIUM ]          ',
      '       ─┤ ■ │CPU│ ■ ├─  >>> CALCUL & AUTONOMIE           ',
      '        └───┴───┴───┘   ───────────────────────          ',
    ],
  },
  automobile: {
    color: ANSI.blue,
    badge: 'SHOWROOM',
    art: [
      '              ______                                     ',
      '          ___/|_||_\\`.__     [ GRAND SALON AUTO ]        ',
      '         (   _    _ _   \\    === 6 MODELES EN SCENE ===  ',
      '         =`-(_)--(_)-`--\'                                ',
    ],
  },
  cookie: {
    color: ANSI.gold,
    badge: 'PATISSERIE',
    art: [
      '             .---.                                       ',
      '           .\' o  o\'.    [ FOURNEE ARTISANALE ]           ',
      '           :  o  o :    CHOCOLAT · MACARONS · COOKIES    ',
      '            `._o_.`                                      ',
    ],
  },
  casino: {
    color: ANSI.red,
    badge: 'JEUX',
    art: [
      '          ┌───┐ ┌───┐   ♠ ♥ ♦ ♣  SALON DES JEUX          ',
      '          │A ♠│ │● ●│   ROULETTE · DES · JETONS          ',
      '          └───┘ └───┘   ────────────────────────         ',
    ],
  },
  toilets: {
    color: ANSI.cyan,
    badge: 'HYGIENE',
    art: [
      '            ___  ___    [ COMMODITES & HYGIENE ]         ',
      '           |   ||   |   SIPHON EN S · EAU COURANTE       ',
      '           |___|| o |   ~~~~~~~~~~~~~~~~~~~~~~~~~~       ',
    ],
  },
  memes: {
    color: ANSI.magenta,
    badge: 'WEB 1.0',
    art: [
      '          ┌─────────┐   [ CULTURE INTERNET & MEMES ]     ',
      '          │ >_ 56k  │   CURSEUR · MODEM · EMOJIS         ',
      '          └─────────┘   # # # # # # # # # # # # #        ',
    ],
  },
}

export function renderTempleLines(): string[] {
  return TEMPLE_ASCII.map((line, idx) => {
    const color = idx < 5 ? ANSI.gold : ANSI.cream
    return paint(centerText(line, INNER), idx < 4 ? ANSI.bold : '', color)
  })
}

export function renderThemeArt(facade: FacadeKind): { color: string; lines: string[] } {
  const vis = THEME_VISUALS[facade]
  return {
    color: vis.color,
    lines: vis.art.map((line) => paint(centerText(line, INNER), vis.color)),
  }
}
