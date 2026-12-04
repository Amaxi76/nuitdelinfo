import {
  findExhibit,
  findRoom,
  getAllExhibits,
  museumName,
  rooms,
  type Room,
} from '../../../shared/data/rooms'
import {
  getExhibitLikes,
  getRoomLikes,
  getTopExhibits,
  getTotalLikes,
  type MuseumStateSnapshot,
} from '../museumState'
import {
  ANSI,
  boxBottom,
  boxDivider,
  boxEmpty,
  boxLine,
  boxParagraph,
  boxTop,
  centerText,
  formatShellCommand,
  INNER,
  padRight,
  paint,
  progressBar,
  truncate,
  visibleWidth,
  wrapText,
} from './ansi'
import { renderTempleLines, renderThemeArt, THEME_VISUALS } from './art'

interface CommandItem {
  icon?: string
  label: string
  cmd: string
  labelColor?: string
  cmdColor?: string
}

function renderCommandGroup(items: CommandItem[], borderColor: string = ANSI.gold): string[] {
  const labelWidth = Math.max(0, ...items.map((item) => visibleWidth(item.label)))
  const canFitSingleLine = items.every((item) => {
    const icon = item.icon ?? '▸'
    return visibleWidth(icon) + 1 + labelWidth + 1 + visibleWidth(item.cmd) <= INNER
  })

  const out: string[] = []
  if (canFitSingleLine) {
    for (const item of items) {
      const icon = item.icon ?? '▸'
      const left = paint(`${icon} ${padRight(item.label, labelWidth)}`, ANSI.bold, item.labelColor ?? ANSI.amber)
      const right = paint(item.cmd, item.cmdColor ?? ANSI.cyan)
      out.push(boxLine(`${left} ${right}`, borderColor))
    }
    return out
  }

  for (const item of items) {
    const icon = item.icon ?? '▸'
    const maxLabelWidth = Math.max(1, INNER - visibleWidth(icon) - 1)
    out.push(boxLine(paint(`${icon} ${truncate(item.label, maxLabelWidth)}`, ANSI.bold, item.labelColor ?? ANSI.amber), borderColor))
    for (const cmdPart of formatShellCommand(item.cmd, INNER, '  ')) {
      out.push(boxLine(paint(cmdPart, item.cmdColor ?? ANSI.cyan), borderColor))
    }
  }
  return out
}

function renderInlineLinks(parts: string[], borderColor: string, textColor: string = ANSI.slate): string[] {
  const sep = '  ·  '
  const lines: string[] = []
  let current = ''
  for (const part of parts) {
    const prefix = lines.length === 0 && current.length === 0 ? '▸ ' : '  '
    if (current.length === 0) {
      current = `${prefix}${part}`
    } else if (visibleWidth(current) + sep.length + visibleWidth(part) <= INNER) {
      current = `${current}${sep}${part}`
    } else {
      lines.push(current)
      current = `  ${part}`
    }
  }
  if (current.length > 0) lines.push(current)
  return lines.map((line) => boxLine(paint(line, textColor), borderColor))
}

export function renderHome(baseUrl: string, state: MuseumStateSnapshot): string {
  const totalExhibits = getAllExhibits().length
  const totalLikes = getTotalLikes(state)
  const signatures = state.guestbook.length

  const lines: string[] = [
    boxTop(`${museumName.toUpperCase()} — EDITION TERMINAL`, ANSI.gold),
    boxEmpty(ANSI.gold),
    ...renderTempleLines().map((l) => boxLine(l, ANSI.gold)),
    boxEmpty(ANSI.gold),
    boxLine(
      paint(centerText('Bienvenue dans le musée interactif 3D... directement dans votre terminal.', INNER), ANSI.bold, ANSI.cream),
      ANSI.gold,
    ),
    boxLine(
      paint(centerText('Explorez 7 galeries thématiques, découvrez des objets cultes et leurs faits,', INNER), ANSI.cream),
      ANSI.gold,
    ),
    boxLine(
      paint(centerText('votez pour vos coups de cœur et signez le livre d\'or partagé avec le web.', INNER), ANSI.cream),
      ANSI.gold,
    ),
    boxEmpty(ANSI.gold),
    boxLine(
      centerText(
        `${paint(`${rooms.length} galeries`, ANSI.bold, ANSI.gold)}  ·  ` +
          `${paint(`${totalExhibits} œuvres`, ANSI.bold, ANSI.cyan)}  ·  ` +
          `${paint(`♥ ${totalLikes} coups de cœur`, ANSI.bold, ANSI.red)}  ·  ` +
          `${paint(`✎ ${signatures} signatures`, ANSI.bold, ANSI.green)}`,
        INNER,
      ),
      ANSI.gold,
    ),
    boxDivider('COMMANDES DISPONIBLES', ANSI.gold),
    ...renderCommandGroup(
      [
        { label: 'Grand Hall', cmd: `curl -sL ${baseUrl}/hall` },
        { label: 'Salle thématique', cmd: `curl -sL ${baseUrl}/salle/automobile` },
        { label: "Fiche d'œuvre", cmd: `curl -sL ${baseUrl}/oeuvre/delorean` },
        { label: 'Palmarès & Livre', cmd: `curl -sL ${baseUrl}/livre-dor` },
        { label: 'Visite animée', cmd: `curl -sL ${baseUrl}/visite` },
      ],
      ANSI.gold,
    ),
    boxDivider('INTERACTIONS EN DIRECT (TERMINAL + WEB)', ANSI.gold),
    ...renderCommandGroup(
      [
        {
          icon: '♥',
          label: 'Coup de cœur',
          cmd: `curl -X POST ${baseUrl}/oeuvre/delorean/aimer`,
          labelColor: ANSI.red,
          cmdColor: ANSI.green,
        },
        {
          icon: '✎',
          label: "Signer le livre d'or",
          cmd: `curl -d "nom=Jury&message=Bravo" ${baseUrl}/livre-dor`,
          labelColor: ANSI.green,
          cmdColor: ANSI.green,
        },
      ],
      ANSI.gold,
    ),
    boxLine(
      paint('Ouvrez la même URL dans un navigateur pour la visite 3D complète.', ANSI.slate),
      ANSI.gold,
    ),
    boxBottom(ANSI.gold),
  ]

  return `${lines.join('\n')}\n`
}

export function renderHall(baseUrl: string, state: MuseumStateSnapshot): string {
  const lines: string[] = [
    boxTop(`${museumName.toUpperCase()} — LE GRAND HALL`, ANSI.gold),
    boxEmpty(ANSI.gold),
    ...boxParagraph(
      'Sept portiques s\'alignent le long de la galerie de marbre. Choisissez une salle pour parcourir ses 3 murs d\'exposition.',
      ANSI.gold,
    ),
    boxEmpty(ANSI.gold),
    boxLine(
      `${paint(padRight('ID', 14), ANSI.bold, ANSI.gold)} ` +
        `${paint(padRight('GALERIE', 42), ANSI.bold, ANSI.gold)} ` +
        `${paint(padRight('ŒUVRES', 7), ANSI.bold, ANSI.gold)} ` +
        `${paint('♥', ANSI.bold, ANSI.red)}`,
      ANSI.gold,
    ),
    boxLine(paint('─'.repeat(INNER), ANSI.slate), ANSI.gold),
  ]

  rooms.forEach((room) => {
    const vis = THEME_VISUALS[room.facade]
    const countLabel = room.walls ? String(room.walls.reduce((sum, w) => sum + w.exhibits.length, 0)) : '3D+'
    const roomLikes = getRoomLikes(room.id, state)
    const idCol = paint(padRight(truncate(room.id, 14), 14), ANSI.bold, vis.color)
    const nameCol = paint(padRight(truncate(room.name, 42), 42), ANSI.cream)
    const countCol = paint(padRight(countLabel, 7), ANSI.cyan)
    const likeCol = paint(`♥ ${roomLikes}`, roomLikes > 0 ? ANSI.red : ANSI.slate)
    lines.push(boxLine(`${idCol} ${nameCol} ${countCol} ${likeCol}`, ANSI.gold))
  })

  lines.push(
    boxDivider('ENTRER DANS UNE SALLE', ANSI.gold),
    ...renderCommandGroup(
      [
        {
          label: 'Salle (ex: sports, automobile, gourmandise, memes)',
          cmd: `curl -sL ${baseUrl}/salle/<id>`,
          cmdColor: ANSI.cyan,
        },
        {
          label: "Palmarès & Livre d'or",
          cmd: `curl -sL ${baseUrl}/livre-dor`,
          cmdColor: ANSI.green,
        },
        {
          label: 'Accueil',
          cmd: `curl -sL ${baseUrl}/`,
          labelColor: ANSI.slate,
          cmdColor: ANSI.slate,
        },
      ],
      ANSI.gold,
    ),
    boxBottom(ANSI.gold),
  )

  return `${lines.join('\n')}\n`
}

export function renderRoom(baseUrl: string, roomId: string, state: MuseumStateSnapshot): { status: number; body: string } {
  const room = findRoom(roomId)
  if (!room) {
    return { status: 404, body: renderNotFound(baseUrl, `/salle/${roomId}`) }
  }
  const { color, lines: artLines } = renderThemeArt(room.facade)
  const roomIndex = rooms.findIndex((r) => r.id === room.id)
  const prevRoom: Room = rooms[(roomIndex + rooms.length - 1) % rooms.length]!
  const nextRoom: Room = rooms[(roomIndex + 1) % rooms.length]!

  const lines: string[] = [
    boxTop(`SALLE ${roomIndex + 1}/${rooms.length} — ${room.name.toUpperCase()}`, color),
    boxEmpty(color),
    ...artLines.map((l) => boxLine(l, color)),
    boxEmpty(color),
    ...boxParagraph(room.intro, color),
  ]

  const roomWalls = room.walls ?? []
  if (roomWalls.length > 0) {
    roomWalls.forEach((wall, idx) => {
      lines.push(boxDivider(`MUR ${idx + 1}/3 — ${wall.title.toUpperCase()}`, color))
      for (const ex of wall.exhibits) {
        const likes = getExhibitLikes(ex.id, state)
        const badge = paint(`♥ ${likes}`, likes > 0 ? ANSI.red : ANSI.slate)
        const left = `${paint('◆', color)} ${paint(truncate(ex.name, 34), ANSI.bold, ANSI.white)} ${paint(`[${ex.id}]`, ANSI.cyan)}`
        const lineHead = `${padRight(left, INNER - 6)} ${padRight(badge, 5)}`
        lines.push(boxLine(lineHead, color))
        lines.push(boxLine(`  ${paint(truncate(ex.teaser, INNER - 2), ANSI.slate)}`, color))
      }
    })
  } else {
    let specialDesc = 'Rotonde de marbre et d\'or dédiée aux toilettes au coquillage : fiche technique complète et pièce maîtresse interactive dans le navigateur 3D.'
    if (room.cookieLab) {
      specialDesc = 'Laboratoire des Cookies : 5 biscuits légendaires exposés sur 3 murs (Cookie RGPD, Recette originale, Cookiemaker 3000, Space Cookie) à explorer en 3D.'
    } else if (room.casino) {
      specialDesc = 'Casino de velours et d\'or : grande table de blackjack jouable avec coach IA (probabilités, stratégie, comptage Hi-Lo), légende du vieil homme et vitrine des artefacts de la chance, en 3D dans le navigateur.'
    } else if (room.arcade) {
      specialDesc = 'Borne d\'arcade géante présentant 10 cartes collector des mèmes qui ont marqué Internet, avec effets sonores et animations 3D dans le navigateur.'
    }
    lines.push(boxDivider('EXPERIENCE INTERACTIVE SPECIALE', color))
    lines.push(...boxParagraph(specialDesc, color))
  }

  const sampleId = roomWalls[0]?.exhibits[0]?.id
  lines.push(boxDivider('NAVIGATION & ACTIONS', color))
  if (sampleId) {
    lines.push(
      ...renderCommandGroup(
        [
          { label: 'Fiche œuvre', cmd: `curl -sL ${baseUrl}/oeuvre/${sampleId}`, labelColor: color, cmdColor: ANSI.cyan },
          {
            icon: '♥',
            label: 'Coup de cœur',
            cmd: `curl -X POST ${baseUrl}/oeuvre/${sampleId}/aimer`,
            labelColor: ANSI.red,
            cmdColor: ANSI.green,
          },
        ],
        color,
      ),
    )
  } else {
    lines.push(
      ...renderCommandGroup(
        [
          { label: 'Ouvrir en 3D', cmd: `${baseUrl}/salle/${room.id}`, labelColor: color, cmdColor: ANSI.cyan },
          { label: "Livre d'or", cmd: `curl -sL ${baseUrl}/livre-dor`, labelColor: color, cmdColor: ANSI.green },
        ],
        color,
      ),
    )
  }
  lines.push(
    ...renderInlineLinks(
      [`Préc. /salle/${prevRoom.id}`, `Suiv. /salle/${nextRoom.id}`, 'Hall /hall'],
      color,
    ),
    boxBottom(color),
  )

  return { status: 200, body: `${lines.join('\n')}\n` }
}

export function renderExhibit(
  baseUrl: string,
  exhibitId: string,
  state: MuseumStateSnapshot,
  flash?: string,
): { status: number; body: string } {
  const ref = findExhibit(exhibitId)
  if (!ref) {
    return { status: 404, body: renderNotFound(baseUrl, `/oeuvre/${exhibitId}`) }
  }

  const all = getAllExhibits()
  const idx = all.findIndex((item) => item.exhibit.id === exhibitId)
  const prev = all[(idx + all.length - 1) % all.length]!
  const next = all[(idx + 1) % all.length]!
  const { room, wall, wallIndex, exhibit } = ref
  const { color, lines: artLines } = renderThemeArt(room.facade)
  const likes = getExhibitLikes(exhibit.id, state)

  const lines: string[] = [
    boxTop(`FICHE D'ŒUVRE — ${exhibit.name.toUpperCase()}`, color),
  ]

  if (flash) {
    lines.push(boxLine(paint(`✓ ${truncate(flash, INNER - 2)}`, ANSI.bold, ANSI.green), color))
    lines.push(boxDivider('', color))
  }

  lines.push(
    ...artLines.map((l) => boxLine(l, color)),
    boxEmpty(color),
    boxLine(
      `${paint('Salle :', ANSI.slate)} ${paint(truncate(room.name, 46), ANSI.bold, color)}  ` +
        `${paint(`♥ ${likes}`, ANSI.bold, ANSI.red)}`,
      color,
    ),
    boxLine(`${paint('Mur   :', ANSI.slate)} ${paint(`Mur ${wallIndex + 1}/3 — ${truncate(wall.title, 54)}`, ANSI.cream)}`, color),
    boxLine(`${paint('Accroche :', ANSI.slate)} ${paint(truncate(exhibit.teaser, 64), ANSI.amber)}`, color),
    boxDivider('HISTOIRE & CONTEXTE', color),
    ...boxParagraph(exhibit.description, color),
    boxDivider('FAITS MARQUANTS', color),
  )

  for (const fact of exhibit.facts) {
    const wrapped = wrapText(fact, INNER - 4)
    wrapped.forEach((wLine, i) => {
      const prefix = i === 0 ? paint('  ★ ', color) : '    '
      lines.push(boxLine(`${prefix}${paint(wLine, ANSI.cream)}`, color))
    })
  }

  lines.push(
    boxDivider('INTERAGIR & CONTINUER', color),
    ...renderCommandGroup(
      [
        {
          icon: '♥',
          label: 'Coup de cœur',
          cmd: `curl -X POST ${baseUrl}/oeuvre/${exhibit.id}/aimer`,
          labelColor: ANSI.red,
          cmdColor: ANSI.green,
        },
        {
          label: 'Retour salle',
          cmd: `curl -sL ${baseUrl}/salle/${room.id}`,
          labelColor: color,
          cmdColor: ANSI.cyan,
        },
      ],
      color,
    ),
    ...renderInlineLinks(
      [`Préc. /oeuvre/${prev.exhibit.id}`, `Suiv. /oeuvre/${next.exhibit.id}`],
      color,
    ),
    boxBottom(color),
  )

  return { status: 200, body: `${lines.join('\n')}\n` }
}

export function renderGuestbook(baseUrl: string, state: MuseumStateSnapshot, flash?: string, isError = false): string {
  const top = getTopExhibits(5, state)
  const maxLikes = Math.max(1, ...top.map((t) => t.likes))

  const lines: string[] = [
    boxTop(`${museumName.toUpperCase()} — PALMARES & LIVRE D'OR`, ANSI.gold),
  ]

  if (flash) {
    const symbol = isError ? '!' : '✓'
    const flashColor = isError ? ANSI.red : ANSI.green
    lines.push(boxLine(paint(`${symbol} ${truncate(flash, INNER - 2)}`, ANSI.bold, flashColor), ANSI.gold))
  }

  lines.push(boxDivider('TOP 5 DES ŒUVRES AIMEES (TERMINAL + WEB)', ANSI.gold))

  top.forEach((entry, rank) => {
    const bar = progressBar(entry.likes, maxLikes, 16, THEME_VISUALS[entry.room.facade].color)
    const label = padRight(truncate(`${rank + 1}. ${entry.exhibit.name}`, 34), 34)
    const idTag = padRight(truncate(`[${entry.exhibit.id}]`, 16), 16)
    const count = paint(`♥ ${entry.likes}`, entry.likes > 0 ? ANSI.red : ANSI.slate)
    lines.push(boxLine(`${paint(label, ANSI.cream)} ${paint(idTag, ANSI.slate)} ${bar} ${count}`, ANSI.gold))
  })

  lines.push(boxDivider(`LIVRE D'OR (${state.guestbook.length} SIGNATURES)`, ANSI.gold))

  const recent = state.guestbook.slice(0, 6)
  for (const entry of recent) {
    const tag = entry.source === 'terminal' ? paint('[CLI]', ANSI.bold, ANSI.cyan) : paint('[WEB]', ANSI.bold, ANSI.magenta)
    const dateStr = entry.createdAt.slice(11, 16)
    lines.push(boxLine(`${tag} ${paint(truncate(entry.author, 32), ANSI.bold, ANSI.gold)} ${paint(`(${dateStr} UTC)`, ANSI.slate)}`, ANSI.gold))
    for (const msgLine of wrapText(entry.message, INNER - 4)) {
      lines.push(boxLine(`    ${paint(msgLine, ANSI.cream)}`, ANSI.gold))
    }
  }

  lines.push(
    boxDivider('SIGNER LE LIVRE D\'OR (SYNCHRONISE AVEC LE SITE WEB)', ANSI.gold),
    ...renderCommandGroup(
      [
        {
          icon: '✎',
          label: 'Signer',
          cmd: `curl -d "nom=Ada&message=Superbe!" ${baseUrl}/livre-dor`,
          labelColor: ANSI.green,
          cmdColor: ANSI.green,
        },
        {
          label: 'Retour au hall',
          cmd: `curl -sL ${baseUrl}/hall`,
          labelColor: ANSI.slate,
          cmdColor: ANSI.cyan,
        },
        {
          label: 'Accueil',
          cmd: `curl -sL ${baseUrl}/`,
          labelColor: ANSI.slate,
          cmdColor: ANSI.slate,
        },
      ],
      ANSI.gold,
    ),
    boxBottom(ANSI.gold),
  )

  return `${lines.join('\n')}\n`
}

export function renderNotFound(baseUrl: string, missingPath: string): string {
  const lines: string[] = [
    boxTop('404 — GALERIE INTROUVABLE', ANSI.red),
    boxEmpty(ANSI.red),
    ...boxParagraph(`Le chemin "${truncate(missingPath, 48)}" ne correspond à aucune galerie ni œuvre du ${museumName}.`, ANSI.red),
    boxDivider('CHEMINS VALIDES', ANSI.red),
    ...renderCommandGroup(
      [
        { label: 'Accueil', cmd: `curl -sL ${baseUrl}/`, labelColor: ANSI.amber, cmdColor: ANSI.cyan },
        { label: 'Grand Hall', cmd: `curl -sL ${baseUrl}/hall`, labelColor: ANSI.amber, cmdColor: ANSI.cyan },
        { label: "Livre d'or", cmd: `curl -sL ${baseUrl}/livre-dor`, labelColor: ANSI.amber, cmdColor: ANSI.cyan },
      ],
      ANSI.red,
    ),
    ...boxParagraph(`Salles : ${rooms.map((r) => r.id).join(', ')}`, ANSI.red, ANSI.cream),
    boxBottom(ANSI.red),
  ]
  return `${lines.join('\n')}\n`
}

export function renderTourFrames(baseUrl: string, state: MuseumStateSnapshot): string[] {
  const frames: string[] = []
  const steps = [
    { step: 1, title: 'APPROCHE DU TEMPLE', gap: 0, note: 'Vous gravissez les six marches de marbre vers le portique dorique...' },
    { step: 2, title: 'OUVERTURE DES PORTES DE BRONZE', gap: 4, note: 'Les vantaux de bronze s\'écartent lentement sur le Grand Hall...' },
    { step: 3, title: 'ENTREE DANS LE GRAND HALL', gap: 8, note: 'Sept galeries thématiques s\'illuminent devant vous !' },
  ]

  for (const s of steps) {
    const door = s.gap === 0 ? '║ :: ║' : `║${' '.repeat(s.gap)}║`
    const lines = [
      boxTop(`VISITE GUIDEE ANIMEE — ETAPE ${s.step}/10`, ANSI.gold),
      boxEmpty(ANSI.gold),
      boxLine(paint(centerText('/\\', INNER), ANSI.bold, ANSI.gold), ANSI.gold),
      boxLine(paint(centerText('____/  NEXUS  \\____', INNER), ANSI.bold, ANSI.gold), ANSI.gold),
      boxLine(paint(centerText('[======================]', INNER), ANSI.gold), ANSI.gold),
      boxLine(paint(centerText(`||  ||  ${door}  ||  ||`, INNER), ANSI.cream), ANSI.gold),
      boxLine(paint(centerText(`||  ||  ${door}  ||  ||`, INNER), ANSI.cream), ANSI.gold),
      boxLine(paint(centerText('__________________________', INNER), ANSI.cream), ANSI.gold),
      boxEmpty(ANSI.gold),
      boxLine(paint(centerText(s.title, INNER), ANSI.bold, ANSI.amber), ANSI.gold),
      boxLine(paint(centerText(truncate(s.note, INNER), INNER), ANSI.cream), ANSI.gold),
      boxLine(centerText(progressBar(s.step, 10, 40, ANSI.gold), INNER), ANSI.gold),
      boxBottom(ANSI.gold),
    ]
    frames.push(`${ANSI.clear}${lines.join('\n')}\n`)
  }

  rooms.forEach((room, i) => {
    const { color, lines: artLines } = renderThemeArt(room.facade)
    const stepNum = i + 4
    const lines = [
      boxTop(`VISITE GUIDEE — GALERIE ${i + 1}/${rooms.length}`, color),
      boxEmpty(color),
      ...artLines.map((l) => boxLine(l, color)),
      boxEmpty(color),
      boxLine(paint(centerText(truncate(room.name, INNER), INNER), ANSI.bold, ANSI.white), color),
      boxLine(paint(centerText(truncate(room.intro, INNER), INNER), ANSI.cream), color),
      boxEmpty(color),
      boxLine(centerText(progressBar(stepNum, 10, 40, color), INNER), color),
      ...formatShellCommand(`curl -sL ${baseUrl}/salle/${room.id}`, INNER, '').map((cmdPart, idx, arr) =>
        boxLine(paint(arr.length === 1 ? centerText(cmdPart, INNER) : cmdPart, ANSI.slate), color),
      ),
      boxBottom(color),
    ]
    frames.push(`${ANSI.clear}${lines.join('\n')}\n`)
  })

  // Final crisp static summary frame so live viewers finish on an actionable screen
  frames.push(`${ANSI.clear}${renderHome(baseUrl, state)}`)
  return frames
}
