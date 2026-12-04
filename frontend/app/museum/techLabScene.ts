import * as THREE from 'three'
import { artefacts } from '~/data/techLab'
import { box, cyl, hallShell, sign } from '~/museum/architecture'
import { LIGHTING } from '~/museum/lighting'
import { M } from '~/museum/materials'
import type { Model } from '~/museum/models'
import { wallFrame } from '~/museum/scenography'
import { buildArtefact, type Artefact } from '~/museum/techArtefacts'

// Salle 2 — Laboratoire High-Tech. Square black/metal room lit by blue, violet and cyan neons.
// Views follow wallFrame: 0 left, 1 front (table and carousel), 2 right, 3 back (exit airlock).
export const TECH_ROOM = 16
export const TECH_EYE = 1.65
export const TECH_DOOR = 3
const H = 6.5
const CAM_Z = 2.4
const TABLE_R = 1.9
const CAROUSEL_R = 1.6
const CAROUSEL_Y = 1.3

const BLUE = 0x2f6bff
const VIOLET = 0x9b4dff
const CYAN = 0x29e6ff

let seed = 11
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647

const holo = (color: number, opacity: number) =>
  new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })

// Secondary holographic interfaces: graphs, gauges and readouts in the background.
function interfaceTex(title: string, kind: number) {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 320
  const g = c.getContext('2d')!
  const col = ['#5fd0ff', '#b98cff', '#5ff0e0'][kind % 3]!
  g.strokeStyle = col
  g.fillStyle = col
  g.lineWidth = 2
  g.strokeRect(4, 4, 504, 312)
  g.font = '600 22px ui-monospace, Menlo, monospace'
  g.fillText(title, 18, 34)
  g.globalAlpha = 0.6
  g.beginPath()
  g.moveTo(18, 46)
  g.lineTo(494, 46)
  g.stroke()
  if (kind % 3 === 0) {
    g.beginPath()
    for (let x = 0; x <= 470; x += 6) g.lineTo(20 + x, 190 + Math.sin(x * 0.05) * 50 * Math.sin(x * 0.011) + (rnd() - 0.5) * 14)
    g.stroke()
  } else if (kind % 3 === 1) {
    for (const r of [40, 75, 110]) {
      g.beginPath()
      g.arc(256, 185, r, 0, Math.PI * (1.2 + rnd() * 0.8))
      g.stroke()
    }
  } else {
    for (let i = 0; i < 14; i++) g.fillRect(24 + i * 33, 290 - rnd() * 200, 20, 1e3)
  }
  g.globalAlpha = 1
  g.font = '16px ui-monospace, Menlo, monospace'
  for (let i = 0; i < 4; i++) g.fillText(`${(rnd() * 999).toFixed(2)} ${['THz', 'K', 'Φ', 'GW'][i]}`, 400, 80 + i * 24)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

export interface CarouselItem {
  pivot: THREE.Group
  artefact: Artefact
  pad: THREE.MeshBasicMaterial
}

export function buildTechLabScene(scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
  scene.background = new THREE.Color(0x020308)
  scene.environmentIntensity = LIGHTING.env.room * 0.5
  camera.position.set(0, TECH_EYE, CAM_Z)
  camera.rotation.order = 'YXZ'
  camera.rotation.x = -0.03

  const wallMat = M.matte(0x07080b, 0.85)
  const panelMat = M.brushed(0x4a5260)
  const darkMetal = M.metal(0x15181e, 0.35)
  const floor = new THREE.MeshStandardMaterial({ color: 0x0a0c12, metalness: 0.6, roughness: 0.18 })
  scene.add(hallShell(TECH_ROOM, H, TECH_ROOM, wallMat, floor, M.matte(0x050608, 0.9)))

  const onWall = <T extends THREE.Object3D>(o: T, w: number, side: number, y: number, inset: number) => {
    const { yaw, fwd, right } = wallFrame(w)
    o.position.copy(fwd).multiplyScalar(TECH_ROOM / 2 - inset).addScaledVector(right, side).setY(y)
    o.rotation.y = yaw
    scene.add(o)
    return o
  }

  // High-tech wall panels in two rows, neon skirting, mid band and cornice, cyan slits between columns.
  for (let w = 0; w < 4; w++) {
    for (const x of [-6, -4, -2, 0, 2, 4, 6]) {
      if (w === TECH_DOOR && Math.abs(x) < 3) continue
      onWall(box(1.8, 2.5, 0.06, panelMat), w, x, 1.55, 0.04)
      onWall(box(1.8, 2.6, 0.06, darkMetal), w, x, 4.4, 0.04)
      onWall(box(1.2, 0.04, 0.02, M.light(BLUE, 1.2)), w, x, 2.4, 0.08)
    }
    for (const x of [-7, -5, -3, -1, 1, 3, 5, 7]) {
      if (w === TECH_DOOR && Math.abs(x) < 3) continue
      onWall(box(0.035, 5.2, 0.02, M.light(CYAN, 1.8)), w, x, 3, 0.03)
    }
    onWall(box(TECH_ROOM, 0.05, 0.03, M.light(BLUE, 2.4)), w, 0, 0.12, 0.03)
    onWall(box(TECH_ROOM, 0.05, 0.03, M.light(VIOLET, 2.4)), w, 0, 2.95, 0.03)
    onWall(box(TECH_ROOM, 0.06, 0.03, M.light(CYAN, 2.2)), w, 0, H - 0.2, 0.03)
  }
  // Ceiling: a cyan ring over the table.
  scene.add(new THREE.Mesh(new THREE.TorusGeometry(3, 0.04, 8, 96).rotateX(Math.PI / 2), M.light(CYAN, 2.4)).translateY(H - 0.05))

  // Background holograms on the front and side walls.
  const holos: { mesh: THREE.Mesh; y: number; phase: number }[] = []
  const hologram = (w: number, side: number, y: number, title: string, wide = 1.8) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(wide, wide * 0.625), new THREE.MeshBasicMaterial({ map: interfaceTex(title, holos.length), transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }))
    mesh.userData.noCast = true
    onWall(mesh, w, side, y, 0.7)
    holos.push({ mesh, y, phase: holos.length * 1.1 })
  }
  hologram(1, -4.6, 3.6, 'SPECTRE TACHYONIQUE', 2.6)
  hologram(1, 4.6, 3.6, 'CHAMP DE CONFINEMENT', 2.6)
  hologram(1, 0, 4.9, 'ARCHIVES · 6 ARTEFACTS', 2.2)
  hologram(0, -2.6, 3.9, 'FLUX TEMPOREL')
  hologram(0, 2.6, 3.9, 'ANALYSE SPECTRALE')
  hologram(2, -2.6, 3.9, 'CALIBRAGE')
  hologram(2, 2.6, 3.9, 'TÉLÉMÉTRIE')
  const title = sign('LABORATOIRE DES TECHNOLOGIES DU FUTUR', 8, 0.5, { fg: '#bfefff', glow: LIGHTING.textGlow, font: `600 SIZEpx 'Helvetica Neue', Arial, sans-serif` })
  onWall(title, 1, 0, 5.9, 0.08)

  // Display cases: lit black metal plinths under glass, each holding a glowing specimen.
  const specimens: THREE.Mesh[] = []
  const vitrine = (w: number, side: number, color: number) => {
    const g = new THREE.Group()
    g.add(box(0.9, 1.0, 0.9, darkMetal, 0, 0.5, 0))
    g.add(box(0.92, 0.03, 0.92, M.light(color, 2), 0, 1.0, 0))
    g.add(box(0.8, 0.9, 0.8, M.glass(0xcfe6ff), 0, 1.47, 0))
    const spec = new THREE.Mesh(rnd() > 0.5 ? new THREE.OctahedronGeometry(0.16) : new THREE.TorusKnotGeometry(0.11, 0.035, 64, 8), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: color, emissiveIntensity: 1.2, metalness: 0.5, roughness: 0.3 }))
    spec.position.y = 1.4
    spec.userData.dynamic = true
    g.add(spec)
    specimens.push(spec)
    onWall(g, w, side, 0, 1.1)
  }
  vitrine(0, -2.6, BLUE)
  vitrine(0, 2.6, VIOLET)
  vitrine(2, -2.6, CYAN)
  vitrine(2, 2.6, BLUE)
  vitrine(1, -6.2, VIOLET)
  vitrine(1, 6.2, CYAN)

  // The round science table: dark metal base, tempered glass top, cyan light ring, hologram projector.
  const tableZ = -1.7
  scene.add(cyl(0.55, 0.8, 0.85, darkMetal, 0, 0.425, tableZ))
  scene.add(cyl(TABLE_R * 0.95, TABLE_R * 0.95, 0.04, M.metal(0x22262e, 0.3), 0, 0.87, tableZ, 96))
  scene.add(cyl(TABLE_R, TABLE_R, 0.05, M.glass(0xbfe8ff), 0, 0.92, tableZ, 96))
  scene.add(new THREE.Mesh(new THREE.TorusGeometry(TABLE_R, 0.03, 10, 128).rotateX(Math.PI / 2), M.light(CYAN, 3)).translateY(0.92).translateZ(tableZ))
  scene.add(new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.02, 8, 96).rotateX(Math.PI / 2), M.light(BLUE, 2.6)).translateY(0.9).translateZ(tableZ))
  scene.add(cyl(0.45, 0.45, 0.03, M.light(CYAN, 1.4), 0, 0.955, tableZ, 64))
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(CAROUSEL_R + 0.3, 0.45, CAROUSEL_Y - 0.95, 64, 1, true), holo(CYAN, 0.05))
  cone.position.set(0, 0.95 + (CAROUSEL_Y - 0.95) / 2, tableZ)
  scene.add(cone)

  // Carousel: 6 artefacts on holographic pads, turning slowly above the table.
  const carousel = new THREE.Group()
  carousel.position.set(0, CAROUSEL_Y, tableZ)
  carousel.userData.dynamic = true
  scene.add(carousel)
  carousel.add(new THREE.Mesh(new THREE.TorusGeometry(CAROUSEL_R, 0.012, 8, 128).rotateX(Math.PI / 2), holo(CYAN, 0.6)))
  const items: CarouselItem[] = artefacts.map((a, i) => {
    const angle = (i / artefacts.length) * Math.PI * 2
    const pivot = new THREE.Group()
    pivot.position.set(Math.sin(angle) * CAROUSEL_R, 0, Math.cos(angle) * CAROUSEL_R)
    pivot.rotation.y = angle // front faces out of the circle
    pivot.userData.pick = i
    const pad = holo(CYAN, 0.25)
    pivot.add(new THREE.Mesh(new THREE.CircleGeometry(0.42, 48).rotateX(-Math.PI / 2), pad))
    const artefact = buildArtefact[a.id]()
    artefact.object.position.y = 0.08
    artefact.object.scale.setScalar(1.35)
    pivot.add(artefact.object)
    carousel.add(pivot)
    return { pivot, artefact, pad }
  })

  // Exit airlock on the back wall: two sliding panels in a cyan neon frame with tech lines.
  const door = new THREE.Group()
  const panels: THREE.Group[] = []
  for (const s of [-1, 1]) {
    const p = new THREE.Group()
    p.add(box(1.7, 4, 0.14, M.brushed(0x2e3440), 0, 2, 0))
    for (const y of [0.8, 1.6, 2.4, 3.2]) p.add(box(1.2, 0.025, 0.02, M.light(CYAN, 1.4), -s * 0.1, y, 0.08))
    p.add(box(0.04, 3.9, 0.02, M.light(BLUE, 1.6), -s * 0.83, 2, 0.08))
    p.position.x = s * 0.86
    door.add(p)
    panels.push(p)
  }
  door.add(box(0.2, 4.4, 0.4, darkMetal, -1.9, 2.2, 0), box(0.2, 4.4, 0.4, darkMetal, 1.9, 2.2, 0), box(4, 0.3, 0.4, darkMetal, 0, 4.35, 0))
  const neon = M.light(CYAN, 3)
  door.add(box(0.05, 4.2, 0.05, neon, -1.78, 2.1, 0.22), box(0.05, 4.2, 0.05, neon, 1.78, 2.1, 0.22), box(3.6, 0.05, 0.05, neon, 0, 4.18, 0.22))
  for (const s of [-1, 1]) {
    // Circuit-like lines running away from the frame.
    door.add(box(1.2, 0.03, 0.02, M.light(CYAN, 1.8), s * 2.6, 3.4, 0), box(0.03, 1.4, 0.02, M.light(CYAN, 1.8), s * 3.2, 2.7, 0), box(0.8, 0.03, 0.02, M.light(VIOLET, 1.8), s * 3.6, 2.0, 0))
  }
  const doorSign = sign('SAS DE SORTIE · RETOUR AU HALL', 3.6, 0.36, { fg: '#bff7ff', glow: LIGHTING.textGlow, font: `700 SIZEpx 'Helvetica Neue', Arial, sans-serif` })
  doorSign.position.set(0, 4.85, 0.05)
  door.add(doorSign)
  const doorLight = new THREE.PointLight(CYAN, 10, 7, 2)
  doorLight.position.set(0, 2.6, 1.2)
  door.add(doorLight)
  door.position.z = TECH_ROOM / 2 - 0.1
  door.rotation.y = Math.PI
  door.userData.pick = 'exit'
  panels.forEach((p) => (p.userData.dynamic = true))
  scene.add(door)

  // Lighting: dim cool fill, coloured neon pools, a white key light on the table.
  scene.add(new THREE.HemisphereLight(0x5060a0, 0x020208, 0.35))
  for (const [x, z, col] of [[-5.5, -5.5, BLUE], [5.5, -5.5, VIOLET], [-5.5, 5, VIOLET], [5.5, 5, BLUE]] as const) {
    const l = new THREE.PointLight(col, 18, 12, 2)
    l.position.set(x, 4.2, z)
    scene.add(l)
  }
  const key = new THREE.SpotLight(0xdff4ff, 60, 12, 0.5, 0.6)
  key.position.set(0, H - 0.2, tableZ + 0.8)
  key.target.position.set(0, CAROUSEL_Y, tableZ)
  scene.add(key, key.target)

  function dress(i: number, model: Model) {
    items[i]!.artefact.dress(model)
  }

  let doorOpen = 0
  function update(t: number, dt: number, hovered: number | null, paused: boolean, leaving: boolean) {
    if (!paused) carousel.rotation.y += dt * 0.18
    items.forEach((it, i) => {
      const active = hovered === i
      it.pivot.position.y = Math.sin(t * 1.1 + i) * 0.05
      it.pivot.scale.setScalar(THREE.MathUtils.lerp(it.pivot.scale.x, active ? 1.12 : 1, Math.min(1, dt * 6)))
      it.pad.opacity += ((active ? 0.6 : 0.22) - it.pad.opacity) * Math.min(1, dt * 6)
      it.artefact.update(t, active)
    })
    for (const h of holos) h.mesh.position.y = h.y + Math.sin(t * 0.6 + h.phase) * 0.05
    specimens.forEach((s, i) => (s.rotation.y = t * (0.4 + i * 0.07)))
    doorOpen += ((leaving ? 1 : 0) - doorOpen) * Math.min(1, dt * 2.5)
    panels.forEach((p, i) => (p.position.x = (i ? 1 : -1) * (0.86 + doorOpen * 1.75)))
  }

  return { items, door, pickables: [...items.map((i) => i.pivot), door], dress, update }
}
