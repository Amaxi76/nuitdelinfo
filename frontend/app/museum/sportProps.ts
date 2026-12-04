import * as THREE from 'three'
import { box, cyl, sign } from './architecture'
import { LIGHTING } from './lighting'
import { M, drawnTex } from './materials'
import type { Model } from './models'
import type { ExitDoor } from './scenography'

const oak = () => M.wood(0xd2ad7c)
const lightOak = () => M.wood(0xdcb98a)
const blackSteel = () => M.metal(0x1e2228, 0.35)
const navySteel = () => M.metal(0x1f2d46, 0.35)
const brushedAlu = () => M.brushed(0xc7cdd6)
const galleryWhite = () => M.matte(0xf5f6f8, 0.45)

// ——— 1. Porte de sortie thématique Sport (vue intérieure) ———
// Porte de gymnase : double battant en acier peint, vitrage armé étroit, barre anti-panique,
// plaque de protection alu et ferme-porte, dans un encadrement aux lignes de piste d'athlétisme.
const DOOR_W = 2.8
const DOOR_H = 2.9
const RECESS = 1.6 // les battants s'ouvrent vers l'extérieur sur ~1,25 m : le mur recule d'autant derrière la porte
// Baie à découper dans le mur (unités porte, x doorScale), masquée par l'encadrement.
export const SPORT_DOOR_OPENING = { w: DOOR_W + 0.2, h: DOOR_H + 0.1 }

export function sportExitDoor(roomSize: number): ExitDoor {
  const W = DOOR_W
  const H = DOOR_H
  const g = new THREE.Group()

  const frameMat = navySteel()
  const leafMat = M.matte(0x24548f, 0.4) // acier peint bleu gymnase
  const trimMat = blackSteel()
  const chrome = M.metal(0xd8dde4, 0.18)
  const trackOrange = M.matte(0xd95632, 0.55)
  const trackBlue = M.matte(0x2856c8, 0.55)
  const whiteLine = M.matte(0xf8fafc, 0.45)

  // Encadrement architectural avec bandes dynamiques inspirées des pistes d'athlétisme
  for (const s of [-1, 1]) {
    const jx = s * (W / 2 + 0.24)
    g.add(box(0.48, H + 0.25, 0.22, frameMat, jx, (H + 0.25) / 2, 0.11))
    // Lignes dynamiques piste d'athlétisme sur les montants latéraux
    g.add(box(0.055, H - 0.15, 0.02, trackOrange, jx - s * 0.11, H / 2, 0.23))
    g.add(box(0.025, H - 0.15, 0.02, whiteLine, jx - s * 0.04, H / 2, 0.23))
    g.add(box(0.055, H - 0.15, 0.02, trackBlue, jx + s * 0.03, H / 2, 0.23))
  }
  // Linteau supérieur
  g.add(box(W + 0.96, 0.32, 0.26, frameMat, 0, H + 0.16, 0.13))
  g.add(box(W + 0.6, 0.045, 0.02, trackOrange, 0, H + 0.06, 0.265))
  g.add(box(W + 0.6, 0.035, 0.02, trackBlue, 0, H + 0.12, 0.265))

  // Seuil aluminium brossé
  g.add(box(W + 0.4, 0.025, 0.36, brushedAlu(), 0, 0.0125, 0.16))

  // Renfoncement derrière la porte (le mur de la salle y est découpé) : assez profond pour les battants ouverts.
  const { w: OW, h: OH } = SPORT_DOOR_OPENING
  const recessMat = galleryWhite()
  for (const s of [-1, 1]) g.add(box(0.02, OH, RECESS, recessMat, s * (OW / 2 + 0.01), OH / 2, -RECESS / 2))
  g.add(box(OW + 0.04, 0.02, RECESS, recessMat, 0, OH + 0.01, -RECESS / 2))
  g.add(box(OW, 0.01, RECESS, M.matte(0x9aa3ad, 0.6), 0, -0.004, -RECESS / 2))
  // Lumière naturelle au fond du renfoncement, visible à l'ouverture
  const daylight = box(OW, OH, 0.02, M.light(0xfff7ea, 1.25), 0, OH / 2, -RECESS + 0.02)
  daylight.userData.noCast = true
  g.add(daylight)

  // Verre armé : maillage fin en losange
  const wiredGlass = drawnTex('sportWiredGlass', 128, (c, sz) => {
    c.fillStyle = '#e8f1fb'
    c.fillRect(0, 0, sz, sz)
    c.strokeStyle = 'rgba(70,80,95,0.55)'
    c.lineWidth = 1.5
    for (let i = -sz; i < sz * 2; i += 16) {
      c.beginPath()
      c.moveTo(i, 0)
      c.lineTo(i + sz, sz)
      c.moveTo(i, sz)
      c.lineTo(i + sz, 0)
      c.stroke()
    }
  })

  // Double battant articulé sur pivots latéraux
  const leafW = W / 2 - 0.02
  const makeLeaf = (side: -1 | 1) => {
    const pivot = new THREE.Group()
    pivot.position.set(side * (W / 2), 0, 0.12)

    const cx = -side * (leafW / 2)
    // Panneau en acier peint et bordure sombre
    pivot.add(box(leafW, H - 0.04, 0.08, leafMat, cx, H / 2, 0))
    pivot.add(box(leafW, 0.04, 0.09, trimMat, cx, 0.04, 0))
    pivot.add(box(leafW, 0.04, 0.09, trimMat, cx, H - 0.04, 0))
    pivot.add(box(0.035, H - 0.04, 0.09, trimMat, -side * (leafW - 0.02), H / 2, 0))

    // Vitrage armé étroit, côté battement, dans un cadre acier
    const vx = -side * (leafW - 0.38)
    pivot.add(box(0.4, 1.0, 0.012, trimMat, vx, 1.85, 0.044))
    const glass = box(0.32, 0.92, 0.01, new THREE.MeshStandardMaterial({ map: wiredGlass, color: 0xdbeafe, emissive: 0xbfd9f8, emissiveIntensity: 0.3, roughness: 0.1 }), vx, 1.85, 0.052)
    glass.userData.noCast = true
    pivot.add(glass)

    // Barre anti-panique horizontale inox sur deux boîtiers
    const barL = leafW - 0.3
    pivot.add(cyl(0.022, 0.022, barL, chrome, cx, 1.0, 0.13, 16).rotateZ(Math.PI / 2))
    for (const ex of [cx - barL / 2, cx + barL / 2]) pivot.add(box(0.09, 0.12, 0.1, trimMat, ex, 1.0, 0.09))

    // Plaque de protection alu en bas, ferme-porte en haut côté charnière
    pivot.add(box(leafW - 0.04, 0.3, 0.008, brushedAlu(), cx, 0.19, 0.044))
    pivot.add(box(0.36, 0.07, 0.07, trimMat, -side * 0.3, H - 0.16, 0.08))

    g.add(pivot)
    return pivot
  }

  const leftLeaf = makeLeaf(-1)
  const rightLeaf = makeLeaf(1)

  // Panneau lumineux "SORTIE" moderne au-dessus du linteau
  g.add(box(1.55, 0.36, 0.1, navySteel(), 0, H + 0.56, 0.15))
  const exitText = sign('SORTIE  ⟶', 1.44, 0.28, {
    fg: '#ffffff',
    bg: '#166534',
    glow: 0.45,
    font: `700 SIZEpx system-ui, 'Helvetica Neue', Arial, sans-serif`,
  })
  exitText.position.set(0, H + 0.56, 0.205)
  g.add(exitText)

  // Appliques LED architecturales de chaque côté de la porte
  for (const s of [-1, 1]) {
    const ax = s * (W / 2 + 0.72)
    g.add(box(0.09, 0.65, 0.07, trimMat, ax, 2.05, 0.04))
    const strip = box(0.035, 0.56, 0.02, M.light(0xfff5e4, 1.35), ax, 2.05, 0.08)
    strip.userData.noCast = true
    g.add(strip)
  }

  // Tapis / couloir piste d'athlétisme discret devant la porte (au lieu du tapis rouge)
  const runnerLen = Math.min(2.6, roomSize / 2 - 2.6)
  const runnerTex = drawnTex('sportExitRunner', 512, (c, s) => {
    c.fillStyle = '#c95638'
    c.fillRect(0, 0, s, s)
    // Texture grain tartan piste d'athlétisme
    for (let i = 0; i < 2400; i++) {
      const x = ((i * 73) % s)
      const y = ((i * 197) % s)
      c.fillStyle = i % 2 ? 'rgba(255,255,255,0.06)' : 'rgba(40,10,0,0.08)'
      c.fillRect(x, y, 3, 3)
    }
    // Lignes blanches de couloirs
    c.fillStyle = '#f8fafc'
    c.fillRect(s * 0.05, 0, s * 0.025, s)
    c.fillRect(s * 0.925, 0, s * 0.025, s)
    c.fillRect(s * 0.49, 0, s * 0.02, s)
    // Ligne d'arrivée / départ
    c.fillRect(s * 0.05, s * 0.14, s * 0.9, s * 0.02)
    // Numéros de couloir
    c.font = `800 ${s * 0.12}px system-ui, Arial, sans-serif`
    c.textAlign = 'center'
    c.fillStyle = 'rgba(255,255,255,0.88)'
    c.fillText('01', s * 0.27, s * 0.84)
    c.fillText('02', s * 0.72, s * 0.84)
  })
  const runnerMat = new THREE.MeshStandardMaterial({ map: runnerTex, roughness: 0.78 })
  const runner = new THREE.Mesh(new THREE.PlaneGeometry(1.7, runnerLen).rotateX(-Math.PI / 2), runnerMat)
  runner.position.set(0, 0.008, roomSize / 2 - runnerLen / 2 - 0.18)
  runner.userData.noCast = true

  // Lumière d'ouverture
  const spill = new THREE.PointLight(0xfff6e5, 0, 10, 2)
  spill.position.set(0, H * 0.55, 1.0)
  g.add(spill)

  let k = 0
  let opening: (() => void) | null = null

  function finish() {
    const d = opening
    opening = () => {}
    k = 1
    d?.()
  }

  return {
    object: g,
    carpet: runner,
    open(done: () => void) {
      if (opening) return
      opening = done
      setTimeout(() => opening && finish(), 2000)
    },
    update(dt: number) {
      if (!opening || k >= 1) return
      k = Math.min(1, k + dt / 1.1)
      const e = k * k * (3 - 2 * k)
      // Les deux battants s'ouvrent vers l'extérieur
      leftLeaf.rotation.y = e * 1.45
      rightLeaf.rotation.y = -e * 1.45
      spill.intensity = e * 7
      if (k >= 1) finish()
    },
  }
}

// ——— 2. Portrait encadré moderne + cartel + chargement texture asynchrone ———
export interface PortraitSpec {
  key: string
  imagePath: string
  athleteName: string
  sportTag: string
  subtitle: string
  cartelLines: [string, string, string]
  accentColor: string
  bgStart: string
  bgEnd: string
  emblem: 'football' | 'swimming'
}

function makePortraitPlaceholder(spec: PortraitSpec): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 768
  c.height = 1024
  const g = c.getContext('2d')!

  // Fond graphique contemporain lumineux & sportif
  const grad = g.createLinearGradient(0, 0, c.width, c.height)
  grad.addColorStop(0, spec.bgStart)
  grad.addColorStop(1, spec.bgEnd)
  g.fillStyle = grad
  g.fillRect(0, 0, c.width, c.height)

  // Motif géométrique discret
  g.strokeStyle = 'rgba(255,255,255,0.12)'
  g.lineWidth = 3
  for (let i = -3; i < 10; i++) {
    g.beginPath()
    g.moveTo(0, i * 115)
    g.lineTo(c.width, i * 115 + 160)
    g.stroke()
  }

  // Bande d'accent en haut
  g.fillStyle = spec.accentColor
  g.fillRect(64, 72, 110, 10)

  // Tag sport
  g.fillStyle = 'rgba(255,255,255,0.82)'
  g.font = `700 26px system-ui, 'Helvetica Neue', Arial, sans-serif`
  g.textAlign = 'left'
  g.fillText(spec.sportTag.toUpperCase(), 64, 128)

  // Silhouette / médaillon graphique épuré au centre
  const cx = c.width / 2
  const cy = 470
  g.save()
  g.beginPath()
  g.arc(cx, cy, 175, 0, Math.PI * 2)
  g.fillStyle = 'rgba(255,255,255,0.1)'
  g.fill()
  g.lineWidth = 4
  g.strokeStyle = 'rgba(255,255,255,0.35)'
  g.stroke()

  // Silhouette buste d'athlète minimaliste
  g.fillStyle = 'rgba(255,255,255,0.88)'
  g.beginPath()
  g.arc(cx, cy - 52, 46, 0, Math.PI * 2)
  g.fill()
  g.beginPath()
  g.ellipse(cx, cy + 78, 92, 74, 0, Math.PI, Math.PI * 2)
  g.fill()

  // Accent sport
  if (spec.emblem === 'football') {
    g.strokeStyle = spec.accentColor
    g.lineWidth = 8
    g.beginPath()
    g.arc(cx, cy, 195, -0.7, 1.3)
    g.stroke()
  } else {
    g.strokeStyle = spec.accentColor
    g.lineWidth = 7
    for (const dy of [125, 152]) {
      g.beginPath()
      for (let x = cx - 140; x <= cx + 140; x += 10) {
        const y = cy + dy + Math.sin((x - cx) * 0.05) * 10
        if (x === cx - 140) g.moveTo(x, y)
        else g.lineTo(x, y)
      }
      g.stroke()
    }
  }
  g.restore()

  // Nom & sous-titre en bas
  g.textAlign = 'center'
  g.fillStyle = '#ffffff'
  g.font = `800 58px system-ui, 'Helvetica Neue', Arial, sans-serif`
  g.fillText(spec.athleteName.toUpperCase(), cx, 780)

  g.fillStyle = 'rgba(255,255,255,0.82)'
  g.font = `500 28px system-ui, 'Helvetica Neue', Arial, sans-serif`
  g.fillText(spec.subtitle, cx, 835)

  // Indication discrète du chemin de texture
  g.fillStyle = 'rgba(255,255,255,0.45)'
  g.font = `500 20px ui-monospace, monospace`
  g.fillText(spec.imagePath, cx, 945)

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

function makeCartel(lines: [string, string, string]) {
  const c = document.createElement('canvas')
  c.width = 768
  c.height = 384
  const g = c.getContext('2d')!

  g.fillStyle = '#fafbfc'
  g.fillRect(0, 0, c.width, c.height)
  g.strokeStyle = '#d5dce5'
  g.lineWidth = 6
  g.strokeRect(12, 12, c.width - 24, c.height - 24)

  g.fillStyle = '#2563eb'
  g.fillRect(42, 46, 56, 8)

  g.textAlign = 'left'
  g.fillStyle = '#111827'
  g.font = `800 46px system-ui, 'Helvetica Neue', Arial, sans-serif`
  g.fillText(lines[0], 42, 118)

  g.fillStyle = '#374151'
  g.font = `600 32px system-ui, 'Helvetica Neue', Arial, sans-serif`
  g.fillText(lines[1], 42, 186)

  g.fillStyle = '#6b7280'
  g.font = `500 27px system-ui, 'Helvetica Neue', Arial, sans-serif`
  g.fillText(lines[2], 42, 246)

  g.fillStyle = '#2563eb'
  g.font = `600 24px system-ui, 'Helvetica Neue', Arial, sans-serif`
  g.fillText('Cliquer sur le portrait pour la biographie →', 42, 326)

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.62, 0.31),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 }),
  )
  plane.userData.noCast = true
  const plate = new THREE.Group()
  plate.add(box(0.64, 0.33, 0.018, M.matte(0xe5e9f0, 0.4), 0, 0, 0))
  plane.position.z = 0.011
  plate.add(plane)
  return plate
}

export function framedPortrait(spec: PortraitSpec): Model {
  const g = new THREE.Group()
  // Le groupe a son origine au niveau du sol (y = 0) pour s'intégrer naturellement avec stand: 'none'
  const cy = 2.25 // hauteur des yeux + présence galerie
  const frameW = 1.96
  const frameH = 2.48
  const border = 0.075
  const depth = 0.085

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x191d24,
    metalness: 0.6,
    roughness: 0.32,
  })
  const innerAccentMat = new THREE.MeshStandardMaterial({
    color: 0x3643ba,
    emissive: 0x3643ba,
    emissiveIntensity: 0,
    roughness: 0.3,
  })

  // Fond / caisson du cadre
  g.add(box(frameW, frameH, 0.03, M.matte(0x14171c, 0.8), 0, cy, 0.015))
  // 4 baguettes du cadre moderne noir mat / métal brossé
  g.add(box(frameW, border, depth, frameMat, 0, cy + frameH / 2 - border / 2, depth / 2))
  g.add(box(frameW, border, depth, frameMat, 0, cy - frameH / 2 + border / 2, depth / 2))
  g.add(box(border, frameH - border * 2, depth, frameMat, -frameW / 2 + border / 2, cy, depth / 2))
  g.add(box(border, frameH - border * 2, depth, frameMat, frameW / 2 - border / 2, cy, depth / 2))

  // Filet lumineux discret sur le pourtour (s'illumine doucement au survol)
  g.add(box(frameW + 0.02, 0.016, 0.02, innerAccentMat, 0, cy + frameH / 2 + 0.008, 0.03))
  g.add(box(frameW + 0.02, 0.016, 0.02, innerAccentMat, 0, cy - frameH / 2 - 0.008, 0.03))

  // Passe-partout blanc musée
  const matW = frameW - border * 2
  const matH = frameH - border * 2
  g.add(box(matW, matH, 0.012, galleryWhite(), 0, cy, 0.036))

  // Toile du portrait (ratio 3:4)
  const artW = matW - 0.24
  const artH = matH - 0.26
  const placeholderTex = makePortraitPlaceholder(spec)
  const artMat = new THREE.MeshStandardMaterial({
    map: placeholderTex,
    roughness: 0.42,
    metalness: 0.02,
  })
  const artPlane = new THREE.Mesh(new THREE.PlaneGeometry(artW, artH), artMat)
  artPlane.position.set(0, cy, 0.045)
  artPlane.userData.noCast = true
  g.add(artPlane)

  // Chargement non bloquant de la vraie image utilisateur (/textures/sport/mbappe.jpg ou marchand.jpg)
  const loader = new THREE.TextureLoader()
  loader.load(
    spec.imagePath,
    (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace
      tex.anisotropy = 8
      // Recadrage propre type CSS object-fit: cover pour éviter toute déformation
      const img = tex.image as { width?: number; height?: number } | undefined
      if (img?.width && img?.height) {
        const imgAspect = img.width / img.height
        const planeAspect = artW / artH
        if (imgAspect > planeAspect) {
          const rx = planeAspect / imgAspect
          tex.repeat.set(rx, 1)
          tex.offset.set((1 - rx) / 2, 0)
        } else {
          const ry = imgAspect / planeAspect
          tex.repeat.set(1, ry)
          tex.offset.set(0, (1 - ry) / 2)
        }
      }
      artMat.map = tex
      artMat.needsUpdate = true
    },
    undefined,
    () => {
      // Fallback propre déjà affiché si le fichier n'est pas encore déposé
    },
  )

  // Vitre anti-reflet subtile devant l'œuvre
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(matW, matH),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.06,
      metalness: 0.05,
      transparent: true,
      opacity: 0.08,
    }),
  )
  glass.position.set(0, cy, 0.072)
  glass.userData.noCast = true
  g.add(glass)

  // Barre d'éclairage tableau au-dessus du cadre
  g.add(box(0.08, 0.08, 0.24, blackSteel(), 0, cy + frameH / 2 + 0.16, 0.12))
  g.add(cyl(0.022, 0.022, 0.9, blackSteel(), 0, cy + frameH / 2 + 0.18, 0.26, 16).rotateZ(Math.PI / 2))
  const picLamp = box(0.82, 0.014, 0.025, M.light(0xfff5e6, 1.3), 0, cy + frameH / 2 + 0.16, 0.26)
  picLamp.userData.noCast = true
  g.add(picLamp)

  // Cartel descriptif discret à droite du cadre
  const cartel = makeCartel(spec.cartelLines)
  cartel.position.set(frameW / 2 + 0.44, 1.48, 0.015)
  g.add(cartel)

  let hoverGlow = 0
  return {
    object: g,
    update(_t, active) {
      hoverGlow += ((active ? 1 : 0) - hoverGlow) * 0.12
      innerAccentMat.emissiveIntensity = hoverGlow * 0.9
    },
  }
}

// ——— 3. Bureau moderne & Poste informatique interactif (Catalogue Decathlon) ———
function makeComputerScreenTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 576
  const g = c.getContext('2d')!

  // Fond blanc épuré Decathlon
  g.fillStyle = '#f5f7fb'
  g.fillRect(0, 0, c.width, c.height)

  // Barre supérieure navigateur
  g.fillStyle = '#e5eaf2'
  g.fillRect(0, 0, c.width, 46)
  for (const [i, col] of ['#ff5f57', '#febc2e', '#28c840'].entries()) {
    g.fillStyle = col
    g.beginPath()
    g.arc(28 + i * 24, 23, 7, 0, Math.PI * 2)
    g.fill()
  }
  g.fillStyle = '#ffffff'
  g.beginPath()
  g.roundRect(120, 10, 620, 26, 13)
  g.fill()
  g.fillStyle = '#475569'
  g.font = `600 14px ui-monospace, monospace`
  g.fillText('🔒  https://www.decathlon.fr/catalogue-sport', 140, 28)

  // Header Decathlon
  g.fillStyle = '#ffffff'
  g.fillRect(0, 46, c.width, 66)
  g.fillStyle = '#3643ba'
  g.fillRect(36, 60, 190, 38)
  g.fillStyle = '#ffffff'
  g.font = `italic 900 24px system-ui, Arial, sans-serif`
  g.fillText('DECATHLON', 52, 87)

  g.fillStyle = '#f1f5f9'
  g.beginPath()
  g.roundRect(256, 62, 480, 34, 17)
  g.fill()
  g.fillStyle = '#64748b'
  g.font = `500 15px system-ui, Arial, sans-serif`
  g.fillText('🔍  Rechercher un vélo gravel, des chaussettes, un sport…', 276, 84)

  // Bannière bleu Decathlon
  const hero = g.createLinearGradient(36, 132, 988, 286)
  hero.addColorStop(0, '#3643ba')
  hero.addColorStop(1, '#0082c3')
  g.fillStyle = hero
  g.beginPath()
  g.roundRect(36, 132, 952, 152, 16)
  g.fill()

  g.fillStyle = '#ffffff'
  g.font = `800 34px system-ui, Arial, sans-serif`
  g.fillText('CATALOGUE SPORT OFFICIEL', 68, 192)
  g.fillStyle = 'rgba(255,255,255,0.88)'
  g.font = `500 20px system-ui, Arial, sans-serif`
  g.fillText('Découvrez les équipements & fiches techniques Decathlon', 68, 228)

  // Bouton CTA jaune Decathlon
  g.fillStyle = '#ffea28'
  g.beginPath()
  g.roundRect(68, 244, 280, 30, 15)
  g.fill()
  g.fillStyle = '#111827'
  g.font = `800 15px system-ui, Arial, sans-serif`
  g.fillText('CLIQUER POUR EXPLORER  →', 94, 264)

  // Aperçu 3 cartes produits
  const cards = [
    { brand: 'VAN RYSEL', title: 'Vélo Gravel SRAM Apex', price: '1 149,99 €', tag: '-14%', col: '#decbbb' },
    { brand: 'DECATHLON', title: 'Chaussettes RS 100 Noir', price: '3,00 €', tag: '★ 4.8', col: '#1f2937' },
    { brand: 'DECATHLON', title: 'Chaussettes RS 100 Blanc', price: '3,99 €', tag: 'Lot de 3', col: '#cbd5e1' },
  ]
  cards.forEach((card, i) => {
    const x = 36 + i * 324
    const y = 308
    g.fillStyle = '#ffffff'
    g.beginPath()
    g.roundRect(x, y, 304, 238, 14)
    g.fill()
    g.strokeStyle = '#e2e8f0'
    g.lineWidth = 2
    g.stroke()

    // Zone visuel
    g.fillStyle = '#f8fafc'
    g.beginPath()
    g.roundRect(x + 14, y + 14, 276, 112, 10)
    g.fill()
    g.fillStyle = card.col
    g.beginPath()
    g.arc(x + 152, y + 70, 34, 0, Math.PI * 2)
    g.fill()

    // Badge
    g.fillStyle = i === 0 ? '#e21a2c' : '#3643ba'
    g.beginPath()
    g.roundRect(x + 22, y + 22, 66, 24, 6)
    g.fill()
    g.fillStyle = '#ffffff'
    g.font = `800 13px system-ui, Arial, sans-serif`
    g.fillText(card.tag, x + 32, y + 39)

    // Texte carte
    g.fillStyle = '#3643ba'
    g.font = `800 14px system-ui, Arial, sans-serif`
    g.fillText(card.brand, x + 18, y + 152)
    g.fillStyle = '#0f172a'
    g.font = `700 19px system-ui, Arial, sans-serif`
    g.fillText(card.title, x + 18, y + 180)
    g.fillStyle = '#ffea28'
    g.beginPath()
    g.roundRect(x + 18, y + 194, 112, 30, 6)
    g.fill()
    g.fillStyle = '#0f172a'
    g.font = `900 17px system-ui, Arial, sans-serif`
    g.fillText(card.price, x + 28, y + 215)
  })

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

export function sportComputerDesk(): Model {
  const g = new THREE.Group()
  const deskH = 0.76
  const deskW = 1.72
  const deskD = 0.82

  // Plateau en bois clair (chêne naturel)
  g.add(box(deskW, 0.048, deskD, lightOak(), 0, deskH - 0.024, 0))
  // Traverse de structure sous plateau
  g.add(box(deskW - 0.22, 0.04, 0.04, blackSteel(), 0, deskH - 0.07, -0.18))
  g.add(box(deskW - 0.22, 0.04, 0.04, blackSteel(), 0, deskH - 0.07, 0.18))

  // Piètement traîneau moderne en acier noir mat
  for (const s of [-1, 1]) {
    const lx = s * (deskW / 2 - 0.12)
    g.add(box(0.045, deskH - 0.05, 0.045, blackSteel(), lx, (deskH - 0.05) / 2, -deskD / 2 + 0.1))
    g.add(box(0.045, deskH - 0.05, 0.045, blackSteel(), lx, (deskH - 0.05) / 2, deskD / 2 - 0.1))
    g.add(box(0.045, 0.032, deskD - 0.16, blackSteel(), lx, 0.016, 0))
    g.add(box(0.045, 0.035, deskD - 0.16, blackSteel(), lx, deskH - 0.068, 0))
  }
  // Panneau de façade ajouré chic côté visiteur (modesty panel léger)
  g.add(box(deskW - 0.34, 0.34, 0.024, M.matte(0xf0f2f6, 0.5), 0, deskH - 0.25, -deskD / 2 + 0.11))

  // Tapis de bureau en feutre anthracite
  g.add(box(0.88, 0.005, 0.38, M.matte(0x2d333d, 0.9), 0, deskH + 0.0025, 0.14))

  // Écran fin widescreen orienté vers le visiteur (+z)
  const monitor = new THREE.Group()
  monitor.position.set(0, deskH, -0.1)
  // Pied aluminium brossé
  monitor.add(box(0.26, 0.014, 0.2, brushedAlu(), 0, 0.007, 0.02))
  const neck = box(0.065, 0.26, 0.022, brushedAlu(), 0, 0.14, -0.04)
  neck.rotation.x = -0.12
  monitor.add(neck)

  // Châssis écran ultra-fin
  const monW = 0.82
  const monH = 0.48
  const monY = 0.42
  monitor.add(box(monW + 0.03, monH + 0.03, 0.024, blackSteel(), 0, monY, 0))
  monitor.add(box(monW + 0.036, monH + 0.036, 0.014, brushedAlu(), 0, monY, -0.008))

  // Surface lumineuse d'écran avec aperçu catalogue Decathlon
  const screenTex = makeComputerScreenTex()
  const screenMat = new THREE.MeshStandardMaterial({
    map: screenTex,
    emissive: 0xffffff,
    emissiveMap: screenTex,
    emissiveIntensity: 0.72,
    roughness: 0.12,
    metalness: 0.05,
  })
  const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(monW, monH), screenMat)
  screenMesh.position.set(0, monY, 0.014)
  screenMesh.userData.noCast = true
  monitor.add(screenMesh)

  // Halo subtil autour du moniteur au survol
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0x3643ba,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  const haloFrame = new THREE.Mesh(new THREE.PlaneGeometry(monW + 0.18, monH + 0.16), haloMat)
  haloFrame.position.set(0, monY, -0.018)
  haloFrame.userData.noCast = true
  monitor.add(haloFrame)

  // Petit voyant LED actif en bas de l'écran
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.008, 12, 8), M.light(0x38bdf8, 1.4))
  led.position.set(monW / 2 - 0.04, monY - monH / 2 - 0.005, 0.014)
  monitor.add(led)
  g.add(monitor)

  // Clavier fin aluminium + touches sombres
  const kb = new THREE.Group()
  kb.position.set(-0.06, deskH + 0.008, 0.17)
  kb.rotation.x = 0.07
  kb.add(box(0.42, 0.012, 0.135, brushedAlu(), 0, 0, 0))
  kb.add(box(0.39, 0.008, 0.11, M.matte(0x242933, 0.55), 0, 0.006, 0))
  g.add(kb)

  // Souris ergonomique
  const mouseBody = new THREE.Mesh(new THREE.SphereGeometry(0.036, 20, 14), M.matte(0x252b34, 0.35))
  mouseBody.scale.set(0.85, 0.45, 1.45)
  mouseBody.position.set(0.28, deskH + 0.016, 0.18)
  g.add(mouseBody)

  // Petite gourde sport design à gauche du bureau
  g.add(cyl(0.038, 0.038, 0.21, M.paint(0x2563eb), -0.62, deskH + 0.105, -0.08, 24))
  g.add(cyl(0.028, 0.032, 0.04, blackSteel(), -0.62, deskH + 0.225, -0.08, 20))

  // Lampe de bureau minimaliste articulée à droite
  g.add(cyl(0.075, 0.085, 0.018, blackSteel(), 0.62, deskH + 0.009, -0.14, 24))
  const arm1 = cyl(0.01, 0.01, 0.34, blackSteel(), 0.62, deskH + 0.17, -0.16, 12)
  arm1.rotation.x = -0.15
  g.add(arm1)
  const arm2 = cyl(0.009, 0.009, 0.24, blackSteel(), 0.55, deskH + 0.34, -0.12, 12)
  arm2.rotation.z = 0.72
  g.add(arm2)
  g.add(cyl(0.055, 0.07, 0.045, blackSteel(), 0.46, deskH + 0.39, -0.08, 20))
  const bulb = cyl(0.048, 0.048, 0.01, M.light(0xfff4dd, 1.35), 0.46, deskH + 0.365, -0.08, 20)
  bulb.userData.noCast = true
  g.add(bulb)

  // Étiquette discrète devant le clavier : "POSTE INTERACTIF · DECATHLON"
  const badge = sign('POSTE INTERACTIF · CATALOGUE DECATHLON', 0.62, 0.075, {
    fg: '#ffffff',
    bg: '#3643ba',
    font: `700 SIZEpx system-ui, Arial, sans-serif`,
  })
  badge.position.set(0, deskH + 0.045, 0.38)
  badge.rotation.x = -0.45
  g.add(badge)

  let hoverMix = 0
  return {
    object: g,
    update(t, active) {
      hoverMix += ((active ? 1 : 0) - hoverMix) * 0.14
      const pulse = active ? 0.05 * Math.sin(t * 4) : 0
      screenMat.emissiveIntensity = 0.72 + hoverMix * 0.28 + pulse
      haloMat.opacity = hoverMix * (0.28 + 0.08 * Math.sin(t * 4))
    },
  }
}

// ——— 4. Décoration & Accessoires Sportifs ———

// Ballon de football (modèle géométrique propre, rayon r)
function soccerBall(r = 0.145) {
  const g = new THREE.Group()
  g.add(new THREE.Mesh(new THREE.SphereGeometry(r, 36, 24), M.matte(0xf7f7f4, 0.42)))
  const ico = new THREE.IcosahedronGeometry(1, 0)
  const pos = ico.attributes.position!
  const seen = new Set<string>()
  const patch = M.matte(0x16181d, 0.45)
  for (let i = 0; i < pos.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(pos, i).normalize()
    const key = v.toArray().map((n) => n.toFixed(2)).join()
    if (seen.has(key)) continue
    seen.add(key)
    const cap = new THREE.Mesh(new THREE.SphereGeometry(r * 1.006, 5, 1, 0, Math.PI * 2, 0, 0.37), patch)
    cap.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v)
    g.add(cap)
  }
  return g
}

// Ballon de basketball texturé avec rainures noires
function basketball(r = 0.155) {
  const tex = drawnTex('basketballTex', 512, (c, s) => {
    c.fillStyle = '#d96226'
    c.fillRect(0, 0, s, s)
    // Grain cuir
    for (let i = 0; i < 3200; i++) {
      c.fillStyle = i % 2 ? 'rgba(255,200,150,0.08)' : 'rgba(90,30,5,0.1)'
      c.fillRect((i * 53) % s, (i * 131) % s, 2, 2)
    }
    c.strokeStyle = '#18181b'
    c.lineWidth = 8
    // Équateur & méridiens
    c.beginPath()
    c.moveTo(0, s / 2)
    c.lineTo(s, s / 2)
    c.moveTo(s * 0.25, 0)
    c.lineTo(s * 0.25, s)
    c.moveTo(s * 0.75, 0)
    c.lineTo(s * 0.75, s)
    c.stroke()
    // Courbes latérales
    for (const cx of [s * 0.25, s * 0.75]) {
      c.beginPath()
      c.arc(cx, s / 2, s * 0.2, 0, Math.PI * 2)
      c.stroke()
    }
  })
  return new THREE.Mesh(new THREE.SphereGeometry(r, 36, 24), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72 }))
}

// Ballon de volleyball moderne (bleu/jaune/blanc)
function volleyball(r = 0.135) {
  const tex = drawnTex('volleyballTex', 256, (c, s) => {
    c.fillStyle = '#f8fafc'
    c.fillRect(0, 0, s, s)
    c.fillStyle = '#2563eb'
    c.fillRect(0, 0, s / 3, s)
    c.fillStyle = '#eab308'
    c.fillRect((2 * s) / 3, 0, s / 3, s)
    c.strokeStyle = '#1e293b'
    c.lineWidth = 4
    c.strokeRect(0, 0, s / 3, s)
    c.strokeRect((2 * s) / 3, 0, s / 3, s)
  })
  return new THREE.Mesh(new THREE.SphereGeometry(r, 32, 20), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 }))
}

// Présentoir / râtelier design à ballons (acier noir mat + étagères chêne clair)
export function ballDisplayRack() {
  const g = new THREE.Group()
  const w = 1.05
  const h = 1.48
  const d = 0.42

  // Socle chêne & montants métalliques
  g.add(box(w + 0.06, 0.06, d + 0.04, lightOak(), 0, 0.03, 0))
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      g.add(box(0.03, h, 0.03, blackSteel(), sx * (w / 2), h / 2, sz * (d / 2 - 0.04)))
    }
    g.add(box(0.03, 0.03, d, blackSteel(), sx * (w / 2), h, 0))
  }

  // 3 niveaux avec barres de maintien et ballons posés dessus
  const levels = [0.42, 0.92, 1.42]
  for (const y of levels) {
    g.add(box(w, 0.026, d - 0.06, oak(), 0, y, 0))
    for (const sz of [-0.1, 0.1]) {
      g.add(cyl(0.01, 0.01, w, blackSteel(), 0, y + 0.035, sz, 12).rotateZ(Math.PI / 2))
    }
  }

  // Ballons sur les 3 étagères
  const b1 = basketball(0.155)
  b1.position.set(-0.26, levels[2]! + 0.17, 0)
  const b2 = soccerBall(0.145)
  b2.position.set(0.26, levels[2]! + 0.16, 0)

  const b3 = soccerBall(0.145)
  b3.position.set(-0.26, levels[1]! + 0.16, 0)
  const b4 = volleyball(0.135)
  b4.position.set(0.26, levels[1]! + 0.15, 0)

  const b5 = basketball(0.155)
  b5.position.set(0, levels[0]! + 0.17, 0)
  b5.rotation.set(0.4, 0.8, 0.2)

  g.add(b1, b2, b3, b4, b5)
  return g
}

// Raquette de tennis / badminton / padel détaillée
function tennisRacket(frameColor = 0x1e3a8a, scale = 1) {
  const g = new THREE.Group()
  const gripMat = M.matte(0x1f2937, 0.85)
  const frameMat = M.paint(frameColor)
  const stringMat = M.matte(0xf8fafc, 0.4)

  // Manche
  g.add(cyl(0.018, 0.02, 0.24, gripMat, 0, -0.34, 0, 10))
  g.add(cyl(0.023, 0.021, 0.025, blackSteel(), 0, -0.46, 0, 10))
  // Cœur en V
  for (const s of [-1, 1]) {
    const strut = cyl(0.009, 0.01, 0.18, frameMat, s * 0.045, -0.15, 0, 10)
    strut.rotation.z = -s * 0.36
    g.add(strut)
  }
  // Tamis ovale
  const head = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.014, 10, 36), frameMat)
  head.scale.set(0.84, 1.12, 1)
  head.position.set(0, 0.1, 0)
  g.add(head)
  // Cordage fin croisé
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.032
    const hLine = Math.sqrt(Math.max(0.01, 1 - (x / 0.13) ** 2)) * 0.33
    g.add(box(0.003, hLine, 0.003, stringMat, x, 0.1, 0))
  }
  for (let j = -4; j <= 4; j++) {
    const y = 0.1 + j * 0.034
    const wLine = Math.sqrt(Math.max(0.01, 1 - ((y - 0.1) / 0.175) ** 2)) * 0.25
    g.add(box(wLine, 0.003, 0.003, stringMat, 0, y, 0))
  }
  g.scale.setScalar(scale)
  return g
}

function padelRacket() {
  const g = new THREE.Group()
  g.add(cyl(0.018, 0.02, 0.18, M.matte(0x111827, 0.85), 0, -0.28, 0, 10))
  // Tête goutte d'eau pleine
  const head = cyl(0.155, 0.155, 0.036, M.paint(0x0ea5e9), 0, 0.03, 0, 28)
  head.rotation.x = Math.PI / 2
  head.scale.set(0.88, 1, 1.15)
  g.add(head)
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.156, 0.019, 10, 32), blackSteel())
  rim.scale.set(0.88, 1.15, 1)
  rim.position.set(0, 0.03, 0)
  g.add(rim)
  // Perforations caractéristiques du padel
  const holeMat = M.matte(0x0f172a, 0.9)
  for (let row = -2; row <= 2; row++) {
    for (let col = -2; col <= 2; col++) {
      if (Math.abs(row) + Math.abs(col) > 3) continue
      g.add(cyl(0.007, 0.007, 0.04, holeMat, col * 0.042, 0.03 + row * 0.046, 0, 8).rotateX(Math.PI / 2))
    }
  }
  return g
}

// Présentoir mural de raquettes (tennis, padel, badminton)
export function racketWallDisplay() {
  const g = new THREE.Group()
  // Panneau support chêne clair + rail noir
  g.add(box(1.55, 1.28, 0.04, lightOak(), 0, 0, 0.02))
  g.add(box(1.42, 0.055, 0.05, blackSteel(), 0, 0.42, 0.05))
  g.add(box(1.42, 0.04, 0.05, blackSteel(), 0, -0.46, 0.05))

  const r1 = tennisRacket(0xd95632, 1.05)
  r1.position.set(-0.46, 0.04, 0.1)
  r1.rotation.z = -0.1
  const r2 = padelRacket()
  r2.position.set(0, 0.06, 0.1)
  const r3 = tennisRacket(0x16a34a, 0.92) // badminton plus fine
  r3.position.set(0.46, 0.04, 0.1)
  r3.rotation.z = 0.1

  g.add(r1, r2, r3)

  // Petit cartouche discret
  const lbl = sign('SPORTS DE RAQUETTE', 0.8, 0.1, {
    fg: '#1e293b',
    bg: '#f8fafc',
    font: `700 SIZEpx system-ui, Arial, sans-serif`,
  })
  lbl.position.set(0, -0.55, 0.05)
  g.add(lbl)
  return g
}

// Coupe / Trophée doré sur piédestal d'exposition
export function trophyPedestal() {
  const g = new THREE.Group()
  // Piédestal galerie blanc & chêne
  g.add(box(0.62, 1.02, 0.62, galleryWhite(), 0, 0.51, 0))
  g.add(box(0.65, 0.05, 0.65, lightOak(), 0, 1.045, 0))
  g.add(box(0.64, 0.04, 0.64, blackSteel(), 0, 0.02, 0))

  // Socle marbre noir du trophée
  const baseY = 1.07
  g.add(cyl(0.14, 0.16, 0.12, M.matte(0x181c22, 0.25), 0, baseY + 0.06, 0, 28))
  // Plaque dorée sur le socle
  g.add(box(0.14, 0.055, 0.01, M.metal(0xd4af37, 0.22), 0, baseY + 0.06, 0.148))

  // Coupe dorée (LatheGeometry)
  const gold = M.metal(0xe2b84c, 0.18)
  const pts = [
    [0, 0],
    [0.09, 0.01],
    [0.055, 0.05],
    [0.032, 0.12],
    [0.042, 0.18],
    [0.145, 0.28],
    [0.185, 0.42],
    [0.195, 0.48],
    [0.175, 0.48],
    [0.155, 0.36],
    [0.08, 0.24],
    [0, 0.22],
  ].map(([x, y]) => new THREE.Vector2(x, y))
  const cup = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), gold)
  cup.position.y = baseY + 0.12
  g.add(cup)

  // Anses latérales de la coupe
  for (const s of [-1, 1]) {
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.013, 10, 24, Math.PI * 1.15), gold)
    handle.position.set(s * 0.175, baseY + 0.46, 0)
    handle.rotation.z = s > 0 ? -Math.PI * 0.55 : Math.PI * 0.45
    g.add(handle)
  }
  return g
}

// Haltères design sur petit râtelier moderne
export function dumbbellStand() {
  const g = new THREE.Group()
  g.add(box(0.76, 0.04, 0.34, lightOak(), 0, 0.02, 0))
  g.add(box(0.04, 0.52, 0.26, blackSteel(), -0.32, 0.28, 0))
  g.add(box(0.04, 0.52, 0.26, blackSteel(), 0.32, 0.28, 0))
  g.add(box(0.68, 0.03, 0.2, blackSteel(), 0, 0.26, 0))
  g.add(box(0.68, 0.03, 0.2, blackSteel(), 0, 0.52, 0))

  const makeDumbbell = (x: number, y: number, r: number) => {
    const db = new THREE.Group()
    db.position.set(x, y, 0)
    db.add(cyl(0.015, 0.015, 0.22, brushedAlu(), 0, 0, 0, 12).rotateX(Math.PI / 2))
    for (const sz of [-0.1, 0.1]) {
      db.add(cyl(r, r, 0.065, M.matte(0x1f242d, 0.45), 0, 0, sz, 6).rotateX(Math.PI / 2))
    }
    return db
  }
  g.add(makeDumbbell(-0.18, 0.34, 0.068))
  g.add(makeDumbbell(0.18, 0.34, 0.068))
  g.add(makeDumbbell(-0.16, 0.59, 0.056))
  g.add(makeDumbbell(0.16, 0.59, 0.056))
  return g
}

// Plots d'entraînement sportifs
export function agilityCones() {
  const g = new THREE.Group()
  const specs: Array<[number, number, number]> = [
    [0, 0, 0xf97316],
    [0.32, 0.16, 0x2563eb],
    [-0.24, 0.28, 0xf97316],
  ]
  for (const [x, z, col] of specs) {
    const cone = new THREE.Group()
    cone.position.set(x, 0, z)
    const mat = M.matte(col, 0.4)
    cone.add(box(0.2, 0.016, 0.2, mat, 0, 0.008, 0))
    cone.add(cyl(0.018, 0.075, 0.28, mat, 0, 0.15, 0, 20))
    cone.add(cyl(0.038, 0.048, 0.045, M.matte(0xf8fafc, 0.35), 0, 0.19, 0, 20))
    g.add(cone)
  }
  return g
}

// Banc en bois style vestiaire chic
export function lockerBench() {
  const g = new THREE.Group()
  const len = 1.65
  const h = 0.46
  // 4 lattes en chêne clair
  for (let i = 0; i < 4; i++) {
    const z = -0.15 + i * 0.1
    g.add(box(len, 0.038, 0.082, lightOak(), 0, h, z))
  }
  // Piètement acier noir + étagère basse à chaussures
  for (const sx of [-1, 1]) {
    const lx = sx * (len / 2 - 0.16)
    g.add(box(0.04, h, 0.42, blackSteel(), lx, h / 2, 0))
  }
  g.add(box(len - 0.36, 0.025, 0.26, blackSteel(), 0, 0.14, 0))
  return g
}

// Plante verte architecturale en pot pour garder l'esprit galerie contemporaine vivante
export function galleryPlant() {
  const g = new THREE.Group()
  // Pot cylindrique céramique blanc mat + terre
  g.add(cyl(0.24, 0.19, 0.46, M.ceramic(0xf4f5f7), 0, 0.23, 0, 28))
  g.add(cyl(0.22, 0.22, 0.03, M.matte(0x3a2a1d, 0.95), 0, 0.44, 0, 24))

  // Tronc + feuillage luxuriant stylisé
  const trunkMat = M.wood(0x6b4f36)
  const leafDark = M.matte(0x2d6a4f, 0.55)
  const leafLight = M.matte(0x40916c, 0.5)
  g.add(cyl(0.024, 0.035, 0.72, trunkMat, 0, 0.76, 0, 12))

  const clusters: Array<[number, number, number, number, boolean]> = [
    [0, 1.25, 0, 0.26, false],
    [0.2, 1.1, 0.12, 0.21, true],
    [-0.19, 1.14, -0.1, 0.22, false],
    [0.12, 0.95, -0.18, 0.19, true],
    [-0.15, 0.96, 0.18, 0.2, true],
    [0.04, 1.44, -0.04, 0.19, true],
  ]
  for (const [x, y, z, r, bright] of clusters) {
    const foliage = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), bright ? leafLight : leafDark)
    foliage.position.set(x, y, z)
    foliage.scale.set(1.15, 0.78, 1.15)
    foliage.rotation.set(x * 3, y * 2, z * 3)
    g.add(foliage)
  }
  return g
}
