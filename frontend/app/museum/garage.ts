import * as THREE from 'three'
import { box, cyl, sign } from './architecture'
import { M, drawnTex } from './materials'

// Industrial exit: heavy roll-up steel door in a bolted frame, hazard stripes, caged lamps, lit SORTIE box,
// bollards. Local frame: opening centred on x = 0, floor y = 0, facing +z, back flush with the wall at z = 0.
// Base opening 3.4 × 3.0 m; scale the group to fit the room.
const W = 3.4
const H = 3.0

const hazard = () =>
  drawnTex('hazard', 256, (g, s) => {
    g.fillStyle = '#e3b21a'
    g.fillRect(0, 0, s, s)
    g.fillStyle = '#141414'
    for (let i = -s; i < s * 2; i += s / 4) {
      g.beginPath()
      g.moveTo(i, 0)
      g.lineTo(i + s / 8, 0)
      g.lineTo(i + s / 8 - s, s)
      g.lineTo(i - s, s)
      g.fill()
    }
  })
const stripes = (repeat: number) => {
  const map = hazard().clone()
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.repeat.set(repeat, 1)
  map.needsUpdate = true
  return new THREE.MeshStandardMaterial({ map, roughness: 0.55, metalness: 0.2 })
}

export function garageDoor(label = 'SORTIE') {
  const g = new THREE.Group()
  const steel = M.metal(0x34373c, 0.45) // painted, worn frame
  const slat = M.brushed(0x8d9399)
  const groove = M.matte(0x1c1e21, 0.7)

  // Bolted steel frame: two jambs and a lintel with the roller drum housing.
  for (const x of [-1, 1]) {
    g.add(box(0.34, H + 0.2, 0.4, steel, x * (W / 2 + 0.17), (H + 0.2) / 2, 0.2))
    const strip = box(0.08, H - 0.4, 0.02, stripes(1), x * (W / 2 + 0.17), 0.2 + (H - 0.4) / 2, 0.41)
    g.add(strip)
    for (let y = 0.35; y < H; y += 0.55) g.add(cyl(0.025, 0.025, 0.03, M.metal(0x9aa0a6, 0.3), x * (W / 2 + 0.06), y, 0.415, 8).rotateX(Math.PI / 2))
  }
  g.add(box(W + 0.68, 0.6, 0.62, steel, 0, H + 0.3, 0.31)) // drum housing
  g.add(box(W + 0.68, 0.06, 0.66, groove, 0, H + 0.02, 0.33))

  // Exterior seen through the door once open: a bright daylight plate, below the bloom threshold.
  const outside = box(W, H, 0.02, M.light(0xfff0d8, 1.3), 0, H / 2, 0.02)
  outside.userData.noCast = true
  g.add(outside)

  // Roll-up curtain: horizontal slats hanging from the drum; opening shrinks it upwards.
  const curtain = new THREE.Group()
  curtain.position.set(0, H, 0.12)
  const n = 12
  for (let i = 0; i < n; i++) {
    const y = -(i + 0.5) * (H / n)
    curtain.add(box(W, H / n - 0.02, 0.06, slat, 0, y, 0))
    curtain.add(box(W, 0.02, 0.05, groove, 0, y - H / n / 2, 0))
  }
  curtain.add(box(W, 0.14, 0.09, stripes(6), 0, -H + 0.07, 0.01)) // bottom bar with hazard stripes
  const stencil = sign(label, 1.9, 0.42, { fg: '#e9e6df', font: `800 SIZEpx 'Arial Black', Impact, sans-serif` })
  stencil.position.set(0, -H * 0.42, 0.04)
  curtain.add(stencil)
  g.add(curtain)

  // Lit emergency box above the drum, caged bulkhead lamps on each jamb, control box, bollards.
  const exitBox = box(1.3, 0.38, 0.12, M.matte(0x0d5c2e, 0.4), 0, H + 0.95, 0.2)
  g.add(exitBox)
  const exitText = sign(`${label} ⟶`, 1.2, 0.3, { fg: '#e8fff0', glow: 0.6, font: `700 SIZEpx system-ui, Arial, sans-serif` })
  exitText.position.set(0, H + 0.95, 0.27)
  g.add(exitText)
  for (const x of [-1, 1]) {
    const lamp = new THREE.Group()
    lamp.add(cyl(0.11, 0.11, 0.08, steel, 0, 0, -0.04, 24).rotateX(Math.PI / 2))
    lamp.add(cyl(0.08, 0.08, 0.1, M.light(0xffd9a0, 1.4), 0, 0, 0.04, 24).rotateX(Math.PI / 2))
    for (const a of [0, Math.PI / 2]) lamp.add(box(0.2, 0.015, 0.015, steel, 0, 0, 0.1).rotateZ(a))
    lamp.position.set(x * (W / 2 + 0.6), H * 0.8, 0.12)
    g.add(lamp)
  }
  g.add(box(0.22, 0.32, 0.1, M.matte(0x5a5e63, 0.5), W / 2 + 0.6, 1.3, 0.05))
  g.add(cyl(0.03, 0.03, 0.03, M.light(0x30ff70, 1.2), W / 2 + 0.6, 1.36, 0.11, 12).rotateX(Math.PI / 2))
  g.add(cyl(0.03, 0.03, 0.03, M.matte(0xb01818, 0.4), W / 2 + 0.6, 1.24, 0.11, 12).rotateX(Math.PI / 2))
  for (const x of [-1, 1]) {
    g.add(cyl(0.09, 0.09, 0.9, M.paint(0xd9a514), x * (W / 2 + 0.35), 0.45, 0.85, 24))
    g.add(cyl(0.092, 0.092, 0.12, M.matte(0x151515, 0.6), x * (W / 2 + 0.35), 0.7, 0.85, 24))
  }
  g.add(box(W + 0.2, 0.02, 0.5, M.brushed(0x6b7076), 0, 0.01, 0.3)) // threshold plate

  // Daylight spilling in as the door opens (no shadow: stays cheap).
  const spill = new THREE.PointLight(0xfff0d8, 0, 9, 2)
  spill.position.set(0, H * 0.6, 1.2)
  g.add(spill)

  let k = 0 // 0 shut … 1 open
  let opening: (() => void) | null = null
  return {
    object: g,
    // Rolls the door up, then calls done. A timer backs it up: a throttled tab still leaves.
    open(done: () => void) {
      if (opening) return
      opening = done
      setTimeout(() => opening && finish(), 2200)
    },
    update(dt: number) {
      if (!opening || k >= 1) return
      k = Math.min(1, k + dt / 1.4)
      const e = k * k * (3 - 2 * k)
      curtain.scale.y = Math.max(0.03, 1 - e) // rolls into the drum
      spill.intensity = e * 6
      if (k >= 1) finish()
    },
  }
  function finish() {
    const d = opening
    opening = () => {} // done once
    k = 1
    d?.()
  }
}

// Wide red carpet with gold edges and a velvet-rope stanchion line on each side. Runs along +z from z = 0 to length.
export function redCarpet(length: number, width: number, stanchionGap = 2.2) {
  const g = new THREE.Group()
  const red = M.velvet(0x8a0d16)
  const gold = M.metal(0xc9a24a, 0.22)
  g.add(box(width, 0.02, length, red, 0, 0.01, length / 2))
  for (const x of [-1, 1]) g.add(box(0.06, 0.025, length, gold, x * (width / 2 - 0.03), 0.0125, length / 2))
  const posts = Math.max(2, Math.round(length / stanchionGap) + 1)
  const step = length / (posts - 1)
  const rope = M.velvet(0x9c1020)
  for (const x of [-1, 1]) {
    const px = x * (width / 2 + 0.35)
    for (let i = 0; i < posts; i++) {
      const z = i * step
      g.add(cyl(0.16, 0.18, 0.04, gold, px, 0.02, z, 32))
      g.add(cyl(0.025, 0.025, 0.95, gold, px, 0.5, z, 16))
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), gold)
      ball.position.set(px, 1.0, z)
      g.add(ball)
      if (i < posts - 1) {
        const sag = new THREE.QuadraticBezierCurve3(new THREE.Vector3(px, 0.93, z), new THREE.Vector3(px, 0.62, z + step / 2), new THREE.Vector3(px, 0.93, z + step))
        g.add(new THREE.Mesh(new THREE.TubeGeometry(sag, 24, 0.022, 8), rope))
      }
    }
  }
  return g
}
