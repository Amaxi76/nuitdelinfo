import * as THREE from 'three'
import type { CarSheet, Exhibit } from '~/data/rooms'
import { box, cyl, hallShell, sign } from '~/museum/architecture'
import { LIGHTING } from '~/museum/lighting'
import { M } from '~/museum/materials'
import { buildModel, type Model } from '~/museum/models'

// Luxury car showroom: one big podium in the middle on a runway that crosses the room, a garage door behind it
// in the axis of the room, a TV screen turned towards the visitor. The camera never moves: the cars slide in and
// out along the runway at a constant height, past the side walls, so they are never seen appearing.
const W = 26 // width (x)
const D = 24 // depth (z): visitor at +z, back wall at -D/2
const H = 8
const BACK = -D / 2
const PODIUM_X = -3.2 // stage on the left, screen on the right
const PODIUM_Z = -1.6
const PODIUM_R = 4.4
const PODIUM_TOP = 0.42
const EYE = new THREE.Vector3(0, 1.75, 7.4)
const SWAP = 1.2 // seconds for a car change
const OFFSTAGE = 19 // distance from the podium where a car is entirely past either side wall

const neon = () => M.light(0xffffff, 2.4) // real light source: above the bloom threshold
const soft = (i: number) => M.light(0xeef2ff, i) // indirect glow: below it

export interface ShowroomCar {
  exhibit: Exhibit
  category: string
}

const smooth = (x: number) => {
  const c = Math.min(1, Math.max(0, x))
  return c * c * (3 - 2 * c)
}

// Horizontal position of a car during a swap (k: 0 → 1). Right chevron (dir 1): the current car leaves to the
// left, the next one comes in from the right. The two phases barely overlap, both cars are off stage by then.
export function swapX(k: number, dir: -1 | 1, leaving: boolean) {
  return leaving ? -dir * OFFSTAGE * smooth(k / 0.62) : dir * OFFSTAGE * (1 - smooth((k - 0.38) / 0.62))
}

function wrap(g: CanvasRenderingContext2D, text: string, maxW: number) {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word
    if (g.measureText(next).width > maxW && line) {
      lines.push(line)
      line = word
    } else line = next
  }
  if (line) lines.push(line)
  return lines
}

const font = (weight: number, px: number) => `${weight} ${px}px 'Helvetica Neue', Helvetica, Arial, sans-serif`
function fit(g: CanvasRenderingContext2D, text: string, maxW: number) {
  if (g.measureText(text).width <= maxW) return text
  let t = text
  while (t.length > 1 && g.measureText(`${t}…`).width > maxW) t = t.slice(0, -1)
  return `${t.trimEnd()}…`
}

// The TV's content: the car on the podium. Few, large lines, high contrast: read from the visitor's spot,
// where the screen spans about a quarter of the view (≈ 0.25 screen px per canvas px at 1280 px wide).
function drawSheet(g: CanvasRenderingContext2D, w: number, h: number, car: ShowroomCar, n: number, total: number) {
  const sheet: CarSheet = car.exhibit.car ?? { maker: '', line: '', year: '', specs: [] }
  const pad = 90
  const inner = w - pad * 2
  g.fillStyle = '#0b0c0e'
  g.fillRect(0, 0, w, h)

  g.fillStyle = '#a3abb3'
  g.font = font(500, 40)
  g.fillText(fit(g, `${car.category.toUpperCase()}  ·  ${n + 1} / ${total}`, inner), pad, 130)

  // 1. Name, shrunk only if it would not fit on one line.
  let px = 140
  g.font = font(400, px)
  while (px > 84 && g.measureText(car.exhibit.name).width > inner) g.font = font(400, (px -= 6))
  g.fillStyle = '#ffffff'
  g.fillText(car.exhibit.name, pad, 290)

  // 2. Maker and year.
  g.fillStyle = '#d6dbe0'
  g.font = font(400, 64)
  g.fillText(fit(g, [sheet.maker, sheet.year].filter(Boolean).join('  ·  '), inner), pad, 380)
  g.fillStyle = '#ffffff4d'
  g.fillRect(pad, 425, inner, 4)

  // 3. Short history: whole sentences, three lines at most.
  g.fillStyle = '#eef1f4'
  g.font = font(400, 60)
  let lines: string[] = []
  for (const sentence of car.exhibit.description.split(/(?<=[.!?])\s+/)) {
    const more = wrap(g, [...lines, sentence].join(' '), inner)
    if (more.length > 3) break
    lines = more
  }
  if (!lines.length) lines = wrap(g, car.exhibit.description, inner).slice(0, 3).map((l, i, a) => (i === a.length - 1 ? fit(g, `${l}…`, inner) : l))
  lines.forEach((l, i) => g.fillText(l, pad, 510 + i * 80))

  // 4. Main specs, two columns.
  const colW = (inner - 60) / 2
  sheet.specs.slice(0, 4).forEach(([label, value], i) => {
    const x = pad + (i % 2) * (colW + 60)
    const y = 790 + Math.floor(i / 2) * 150
    g.fillStyle = '#a3abb3'
    g.font = font(500, 38)
    g.fillText(fit(g, label.toUpperCase(), colW), x, y)
    g.fillStyle = '#ffffff'
    g.font = font(400, 58)
    g.fillText(fit(g, value, colW), x, y + 66)
  })

  // 5. One extra fact along the bottom.
  const extra = car.exhibit.facts.find((f) => !f.startsWith('Modèle 3D'))
  if (extra) {
    g.fillStyle = '#c3c9cf'
    g.font = font(400, 46)
    g.fillText(fit(g, extra, inner), pad, h - 70)
  }
}

// Sleek sectional garage door: brushed aluminium panels, slim frame, white LED outline. Faces +z.
function garageDoor() {
  const dw = 6.2
  const dh = 4.8
  const g = new THREE.Group()
  const frame = M.metal(0x1a1b1e, 0.3)
  for (const x of [-1, 1]) g.add(box(0.28, dh + 0.28, 0.3, frame, x * (dw / 2 + 0.14), (dh + 0.28) / 2, 0.15))
  g.add(box(dw + 0.56, 0.28, 0.3, frame, 0, dh + 0.14, 0.15))
  for (const x of [-1, 1]) g.add(box(0.025, dh + 0.3, 0.02, neon(), x * (dw / 2 + 0.3), (dh + 0.3) / 2, 0.31))
  g.add(box(dw + 0.62, 0.025, 0.02, neon(), 0, dh + 0.3, 0.31))
  const outside = box(dw, dh, 0.02, M.light(0xf4f6ff, 1.2), 0, dh / 2, 0.01) // daylight once open
  outside.userData.noCast = true
  g.add(outside)
  const curtain = new THREE.Group()
  curtain.position.set(0, dh, 0.08)
  const n = 8
  const panel = M.brushed(0x9a9fa6)
  const joint = M.matte(0x16171a, 0.5)
  for (let i = 0; i < n; i++) {
    const y = -(i + 0.5) * (dh / n)
    curtain.add(box(dw, dh / n - 0.025, 0.06, panel, 0, y, 0))
    curtain.add(box(dw, 0.025, 0.05, joint, 0, y - dh / n / 2, 0))
  }
  g.add(curtain)
  const spill = new THREE.PointLight(0xf4f6ff, 0, 12, 2)
  spill.position.set(0, dh * 0.5, 1.5)
  g.add(spill)
  g.userData.pick = 'exit'

  let k = 0
  let done: (() => void) | null = null
  const finish = () => {
    const d = done
    done = () => {}
    d?.()
  }
  return {
    object: g,
    open(cb: () => void) {
      if (done) return
      done = cb
      setTimeout(finish, 2400) // a throttled tab still leaves
    },
    update(dt: number) {
      if (!done || k >= 1) return
      k = Math.min(1, k + dt / 1.5)
      const e = k * k * (3 - 2 * k)
      curtain.scale.y = Math.max(0.02, 1 - e)
      spill.intensity = e * 8
      if (k >= 1) finish()
    },
  }
}

export function buildCarShowroomScene(scene: THREE.Scene, camera: THREE.PerspectiveCamera, cars: ShowroomCar[]) {
  scene.background = new THREE.Color(0x0a0a0b)
  scene.environmentIntensity = LIGHTING.env.room
  camera.rotation.order = 'YXZ'
  camera.position.set(EYE.x, EYE.y, EYE.z + 3) // walks in on arrival
  camera.rotation.x = -0.08

  // Shell: charcoal satin walls, black polished floor, dark ceiling. No columns: the volume stays clear.
  scene.add(hallShell(W, H, D, M.matte(0x1b1c1f, 0.55), M.floor(0x121214, 0x2c2c31), M.matte(0x0e0f11, 0.9)))
  scene.add(new THREE.HemisphereLight(0xe8edf5, 0x141416, 0.4))

  // Indirect ceiling: floating dark panel washed by a hidden cove, a few recessed downlights.
  const P = 15
  const ceil = box(P, 0.3, D - 6, M.matte(0x141517, 0.85), 0, H - 0.8, 0)
  ceil.userData.noCast = true
  const wash = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(Math.PI / 2), soft(0.5))
  wash.position.y = H - 0.02
  wash.userData.noCast = true
  scene.add(ceil, wash)
  for (let x = -P / 2 + 2; x < P / 2; x += 3.6)
    for (let z = -(D - 6) / 2 + 2; z < (D - 6) / 2; z += 3.6) scene.add(cyl(0.08, 0.08, 0.02, M.light(0xfff8f0, 1.2), x, H - 0.96, z, 24))

  // White neon lines built into the architecture: floor-level skirting and vertical slits on the side walls.
  for (const s of [-1, 1]) {
    scene.add(box(0.02, 0.025, D - 0.4, neon(), s * (W / 2 - 0.03), 0.06, 0))
    for (let z = -D / 2 + 3; z < D / 2 - 1; z += 4.2) scene.add(box(0.02, H - 2.2, 0.035, soft(1.2), s * (W / 2 - 0.03), H / 2 - 0.3, z))
  }
  scene.add(box(W - 0.4, 0.025, 0.02, neon(), 0, 0.06, BACK + 0.03))

  // Back wall: a slightly lighter stone band framing the door and the screen.
  scene.add(box(W - 2, H - 2.6, 0.06, M.matte(0x232428, 0.45), 0, (H - 2.6) / 2 + 0.6, BACK + 0.03))

  const door = garageDoor()
  door.object.position.set(PODIUM_X, 0, BACK + 0.06) // behind the podium
  scene.add(door.object)
  // Lit exit sign over the door: white lettering on a dark plate, below bloom so it stays crisp.
  const exitSign = new THREE.Group()
  exitSign.add(box(4.2, 1.0, 0.06, M.matte(0x0c0d0f, 0.5), 0, 0, 0))
  const exitText = sign('SORTIE', 3.8, 0.78, { fg: '#ffffff', glow: LIGHTING.textGlow, font: `500 SIZEpx 'Helvetica Neue', Helvetica, Arial, sans-serif` })
  exitText.position.z = 0.04
  exitSign.add(exitText, box(4.2, 0.02, 0.02, neon(), 0, -0.51, 0.03))
  exitSign.position.set(PODIUM_X, 5.95, BACK + 0.1)
  exitSign.userData.pick = 'exit'
  scene.add(exitSign)

  // TV screen on a slim stand, right of the stage, turned towards the visitor. Unlit material, not tone-mapped:
  // the room's neons never wash it out, no reflection on it, and it stays below the bloom threshold.
  const canvas = document.createElement('canvas')
  canvas.width = 1600
  canvas.height = 1200
  const g2 = canvas.getContext('2d')!
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  const SW = 8
  const SH = (SW * 3) / 4
  const TV_Y = 3.8
  const tv = new THREE.Group()
  tv.add(box(SW + 0.14, SH + 0.14, 0.1, M.matte(0x050506, 0.9), 0, 0, 0))
  const screenMat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), screenMat)
  screen.position.z = 0.055
  screen.userData.noCast = true
  tv.userData.pick = 'tv'
  tv.add(screen)
  tv.add(box(0.16, TV_Y - SH / 2, 0.16, M.metal(0x1a1b1e, 0.35), 0, -(TV_Y - SH / 2) / 2 - SH / 2, -0.1)) // stand
  // Right half of the view, as large as fits a 16:9 view, behind the runway so passing cars never cross it.
  tv.position.set(5, TV_Y, -5.5)
  tv.rotation.y = Math.atan2(EYE.x - 5, EYE.z + 5.5) // faces the visitor
  scene.add(tv)
  const SCREEN = 0.92 // max brightness of the screen

  // Podium: dark metal drum, glossy black turntable, hidden LED ring underneath so it floats on light.
  const podium = new THREE.Group()
  podium.position.set(PODIUM_X, 0, PODIUM_Z)
  podium.add(cyl(PODIUM_R, PODIUM_R + 0.06, PODIUM_TOP - 0.06, M.metal(0x16171a, 0.3), 0, (PODIUM_TOP - 0.06) / 2 + 0.06, 0, 128))
  podium.add(cyl(PODIUM_R - 0.25, PODIUM_R - 0.25, 0.06, M.metal(0x141518, 0.35), 0, 0.03, 0, 128))
  const underglow = new THREE.Mesh(new THREE.TorusGeometry(PODIUM_R - 0.1, 0.02, 8, 160).rotateX(Math.PI / 2), neon())
  underglow.position.y = 0.04
  podium.add(underglow)
  const edge = new THREE.Mesh(new THREE.TorusGeometry(PODIUM_R + 0.01, 0.012, 8, 160).rotateX(Math.PI / 2), soft(1.3))
  edge.position.y = PODIUM_TOP - 0.02
  podium.add(edge)
  const turntable = new THREE.Group()
  turntable.position.y = PODIUM_TOP
  turntable.add(cyl(PODIUM_R - 0.18, PODIUM_R - 0.18, 0.02, M.matte(0x08080a, 0.1), 0, 0, 0, 128))
  podium.add(turntable)
  scene.add(podium)

  // Runway across the room at the podium's height: cars arrive and leave along it, never through the floor.
  const runway = box(W, PODIUM_TOP - 0.005, 3, M.metal(0x16171a, 0.3), 0, (PODIUM_TOP - 0.005) / 2, PODIUM_Z)
  runway.userData.noCast = true
  scene.add(runway, box(W, 0.012, 0.012, soft(1.3), 0, PODIUM_TOP - 0.02, PODIUM_Z + 1.505))

  // Lighting the car: soft key from above-front, two rims from the back, all neutral white.
  const spot = (x: number, y: number, z: number, i: number, shadow = false) => {
    const s = new THREE.SpotLight(0xf6f8ff, i, 24, 0.42, 0.75)
    s.position.set(x, y, z)
    s.target.position.set(PODIUM_X, 0.6, PODIUM_Z)
    s.castShadow = shadow
    s.userData.dynamicShadow = shadow // the car spins under it
    s.shadow.mapSize.set(1024, 1024)
    s.shadow.bias = -0.0005
    scene.add(s, s.target)
  }
  spot(PODIUM_X, H - 1, PODIUM_Z + 3.2, 160, true)
  spot(PODIUM_X - 5, H - 1.2, PODIUM_Z - 4, 70)
  spot(PODIUM_X + 5, H - 1.2, PODIUM_Z - 4, 70)

  // Cars: one holder each on the stage, all at the same height. Built-in models are centred and grounded
  // on their own bounds (some were built to float in water); external files already are.
  const stage = new THREE.Group()
  stage.position.set(PODIUM_X, PODIUM_TOP + 0.01, PODIUM_Z) // on the turntable's surface
  scene.add(stage)
  const holders = cars.map((c, i) => {
    const kind = c.exhibit.model
    const model: Model = kind && typeof buildModel[kind] === 'function' ? buildModel[kind]() : { object: new THREE.Group() }
    const b = new THREE.Box3().setFromObject(model.object)
    if (!b.isEmpty()) model.object.position.sub(new THREE.Vector3((b.min.x + b.max.x) / 2, b.min.y, (b.min.z + b.max.z) / 2))
    const holder = new THREE.Group().add(model.object)
    holder.userData.pick = i
    holder.visible = i === 0
    holder.position.y = Math.min(0.4, c.exhibit.display?.fx?.lift ?? 0) // the flying car hovers, at a fixed height
    stage.add(holder)
    return { holder, model, yaw: -0.5, from: 0 }
  })

  let current = 0
  let leaving = -1
  let dir: -1 | 1 = 1
  let k = 1
  let shownOnScreen = 0
  let grabbed = -1 // car held by the visitor: its slow auto-turn pauses
  const redraw = () => {
    drawSheet(g2, canvas.width, canvas.height, cars[shownOnScreen]!, shownOnScreen, cars.length)
    tex.needsUpdate = true
  }
  redraw()
  screenMat.color.setScalar(SCREEN)

  return {
    door,
    pickables: [door.object, exitSign, tv, ...holders.map((h) => h.holder)],
    // Starts a swap; refused while one is running, so the car shown always is the selected one.
    show(next: number, d: -1 | 1) {
      if (next === current || k < 1) return false
      grabbed = -1
      leaving = current
      current = next
      dir = d
      k = 0
      const out = holders[leaving]!
      out.from = out.yaw
      const inc = holders[current]!
      inc.yaw = d === 1 ? Math.PI : 0 // arrives nose first (models face +x)
      inc.holder.position.x = d * OFFSTAGE
      inc.holder.visible = true
      return true
    },
    // Mouse inspection: only the car on show, never during a swap.
    grab(i: number | null) {
      grabbed = i !== null && i === current && k >= 1 ? i : -1
      return grabbed >= 0
    },
    turn(d: number) {
      if (grabbed >= 0) holders[grabbed]!.yaw += d
    },
    dress(i: number, m: Model) {
      const h = holders[i]!
      h.holder.remove(h.model.object)
      h.holder.add(m.object)
      h.model = m
    },
    update(t: number, dt: number, hovered: number | null, exiting: boolean) {
      const target = exiting ? new THREE.Vector3(0, EYE.y, EYE.z - 2) : EYE
      camera.position.lerp(target, Math.min(1, dt * (exiting ? 1.2 : 2)))
      door.update(dt)
      turntable.rotation.y = t * 0.12
      if (k < 1) k = Math.min(1, k + dt / SWAP)

      for (const [i, h] of holders.entries()) {
        if (!h.holder.visible) continue
        if (i === leaving) {
          // Turns nose-first towards the exit while it starts to slide.
          const aim = dir === 1 ? Math.PI : 0
          const to = aim + Math.round((h.from - aim) / (2 * Math.PI)) * 2 * Math.PI
          h.yaw = THREE.MathUtils.lerp(h.from, to, smooth(k / 0.35))
          h.holder.position.x = swapX(k, dir, true)
        } else if (i === current) {
          h.holder.position.x = k < 1 ? swapX(k, dir, false) : 0
          if (k >= 1 && i !== grabbed) h.yaw += dt * 0.12 // on show: turns slowly with the turntable
        }
        h.holder.rotation.y = h.yaw
        h.model.update?.(t, hovered === i)
      }
      if (k >= 1 && leaving >= 0) {
        holders[leaving]!.holder.visible = false
        holders[leaving]!.holder.position.x = 0
        leaving = -1
      }

      // Screen: fades out with the leaving car, switches while both cars are off stage, fades back in.
      if (k < 1 || shownOnScreen !== current) {
        if (k >= 0.5 && shownOnScreen !== current) {
          shownOnScreen = current
          redraw()
        }
        screenMat.color.setScalar(SCREEN * Math.min(1, Math.abs(1 - 2 * k) * 1.6))
      }
    },
  }
}
