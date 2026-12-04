import * as THREE from 'three'
import { box, column, cyl, sign } from './architecture'
import { M, drawnTex, hash } from './materials'
import { LIGHTING } from './lighting'
import { buildModel, cookieMesh, die } from './models'

// One bespoke entrance per room theme. Local frame: bay centred on x = 0, 14 m wide (|x| < 7), floor y = 0,
// gallery wall surface at z = 0, visitor side towards +z, top of the facade at y = 10.4 (the gallery's shared
// entablature, columns and plinth frame it). `door` is what the visitor clicks to enter.
export type FacadeKind = 'sports' | 'tech' | 'automobile' | 'cookie' | 'casino' | 'toilets' | 'memes'
export interface Facade {
  group: THREE.Group
  door: THREE.Object3D
  update?: (t: number) => void
}

const TOP = 10.4
const dark = () => M.matte(0x0b0907, 1)

// Long exhibition names go on two balanced lines.
function twoLines(name: string) {
  const w = name.toUpperCase().split(' ')
  let best = 1
  for (let i = 1; i < w.length; i++) {
    const d = Math.abs(w.slice(0, i).join(' ').length - w.slice(i).join(' ').length)
    if (d < Math.abs(w.slice(0, best).join(' ').length - w.slice(best).join(' ').length)) best = i
  }
  return `${w.slice(0, best).join(' ')}\n${w.slice(best).join(' ')}`
}

function archShape(w: number, spring: number) {
  const r = w / 2
  return new THREE.Shape().moveTo(-r, 0).lineTo(r, 0).lineTo(r, spring).absarc(0, spring, r, 0, Math.PI, false).lineTo(-r, 0)
}
// Arch opening seen as a dark recess; sits just in front of the wall plane at z.
function recess(w: number, spring: number, z: number, m: THREE.Material = dark()) {
  const me = new THREE.Mesh(new THREE.ShapeGeometry(archShape(w, spring), 24), m)
  me.position.z = z
  return me
}
// Semicircular moulded ring (voussoirs) of an arch, springing at y = 0.
function archRing(w: number, t: number, d: number, m: THREE.Material) {
  const r = w / 2
  const s = new THREE.Shape().absarc(0, 0, r + t, 0, Math.PI, false).lineTo(-r, 0).absarc(0, 0, r, Math.PI, 0, true).lineTo(r + t, 0)
  const geo = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 32 })
  return new THREE.Mesh(geo, m)
}
function leaves(w: number, h: number, m: THREE.Material, handle: THREE.Material, z: number) {
  const g = new THREE.Group()
  for (const s of [-1, 1]) {
    g.add(box(w / 2 - 0.02, h, 0.1, m, (s * w) / 4, h / 2, z))
    g.add(cyl(0.025, 0.025, 0.5, handle, s * 0.15, h * 0.45, z + 0.09, 16))
  }
  return g
}
function pointLight(color: number, intensity: number, dist: number, x: number, y: number, z: number) {
  const l = new THREE.PointLight(color, intensity, dist, 2)
  l.position.set(x, y, z)
  return l
}
function spot(color: number, intensity: number, from: THREE.Vector3, to: THREE.Vector3, angle = 0.5) {
  const s = new THREE.SpotLight(color, intensity, 25, angle, 0.7, 1.5)
  s.position.copy(from)
  s.target.position.copy(to)
  return [s, s.target] as const
}

// ——— Le Panthéon des Sports: two-tier arcade of an antique stadium, bronze braziers, running track ———
function sports(name: string): Facade {
  const g = new THREE.Group()
  const trav = M.stone(0xd6c4a0)
  const bronze = M.metal(0x8a5a2c, 0.35)
  g.add(box(14, TOP - 0.4, 0.5, trav, 0, (TOP + 0.4) / 2, 0.25))

  // Ground tier: great central arch (the door) and two smaller arches on each side, separated by engaged columns.
  const door = new THREE.Group()
  door.add(recess(3.4, 4.0, 0.51).translateY(0.4))
  door.add(leaves(3.3, 4.0, M.metal(0x6e4523, 0.45), M.metal(0xc9a24a, 0.2), 0.5).translateY(0.4))
  g.add(door)
  g.add(archRing(3.4, 0.34, 0.3, trav).translateY(4.4).translateZ(0.5))
  for (const x of [-6, -3.6, 3.6, 6]) {
    g.add(recess(1.8, 2.4, 0.51).translateX(x).translateY(0.4))
    g.add(archRing(1.8, 0.26, 0.25, trav).translateX(x).translateY(2.8).translateZ(0.5))
    // Bronze shield above each side arch.
    g.add(cyl(0.42, 0.42, 0.08, bronze, x, 5.2, 0.58).rotateX(Math.PI / 2))
    g.add(cyl(0.12, 0.12, 0.12, M.metal(0xc9a24a, 0.2), x, 5.2, 0.62).rotateX(Math.PI / 2))
  }
  for (const x of [-4.8, -2.4, 2.4, 4.8]) {
    const c = column(6.2, 0.26, trav, trav)
    c.position.set(x, 0.4, 0.55)
    g.add(c)
  }
  g.add(box(14, 0.45, 0.9, trav, 0, 6.85, 0.45)) // cornice between the tiers
  const title = sign(twoLines(name), 11, 1.3, { fg: '#4f3414', shadow: true })
  title.position.set(0, 7.75, 0.52)
  g.add(title)
  // Upper tier: small arcade with a bronze laurel wreath at its centre.
  for (let i = -3; i <= 3; i++) {
    if (i === 0) continue
    g.add(recess(1.1, 0.8, 0.51).translateX(i * 1.75).translateY(8.7))
    g.add(archRing(1.1, 0.16, 0.2, trav).translateX(i * 1.75).translateY(9.5).translateZ(0.5))
  }
  const wreath = new THREE.Group()
  const gold = M.metal(0xb8862e, 0.3)
  wreath.add(new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.04, 8, 48, Math.PI * 1.7).rotateZ(-Math.PI * 0.35 - Math.PI / 2), gold))
  for (let i = 0; i < 30; i++) {
    const a = -Math.PI * 0.85 + (i / 29) * Math.PI * 1.7 - Math.PI / 2
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 6).scale(1, 2.2, 0.35), gold)
    leaf.position.set(Math.cos(a) * 0.75, Math.sin(a) * 0.75, 0)
    leaf.rotation.z = a + (i % 2 ? 0.6 : -0.6)
    wreath.add(leaf)
  }
  wreath.position.set(0, 9.25, 0.62)
  g.add(wreath)

  // Bronze braziers on tripods, with living flames.
  const flames: THREE.Mesh[] = []
  const fires: THREE.PointLight[] = []
  for (const x of [-4.2, 4.2]) {
    for (let k = 0; k < 3; k++) {
      const leg = cyl(0.035, 0.05, 1.9, bronze, x + Math.cos((k * Math.PI * 2) / 3) * 0.3, 0.95, 2.6 + Math.sin((k * Math.PI * 2) / 3) * 0.3, 12)
      leg.rotation.z = Math.cos((k * Math.PI * 2) / 3) * -0.12
      leg.rotation.x = Math.sin((k * Math.PI * 2) / 3) * 0.12
      g.add(leg)
    }
    g.add(new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.25, 0.02], [0.5, 0.25], [0.55, 0.32]].map(([a, b]) => new THREE.Vector2(a, b)), 32), bronze).translateX(x).translateY(1.9).translateZ(2.6))
    for (let k = 0; k < 3; k++) {
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.22 - k * 0.05, 0.8 - k * 0.15, 16, 1, true), M.light([0xff7a1a, 0xffa23a, 0xffd27a][k]!, 5 + k * 2))
      f.position.set(x, 2.55, 2.6)
      f.userData.noCast = true
      flames.push(f)
      g.add(f)
    }
    const l = pointLight(0xff8a3a, 4, 8, x, 3, 2.8)
    fires.push(l)
    g.add(l)
  }

  // Red running track with white lanes in front of the stadium.
  const track = drawnTex('track', 512, (c, s) => {
    c.fillStyle = '#9b3a26'
    c.fillRect(0, 0, s, s)
    for (let i = 0; i < 3000; i++) {
      c.fillStyle = `rgba(0,0,0,${0.05 + (i % 7) * 0.01})`
      c.fillRect((i * 131) % s, (i * 71) % s, 2, 2)
    }
    c.fillStyle = '#f2efe6'
    for (let i = 1; i < 6; i++) c.fillRect(0, (i * s) / 6 - 3, s, 6)
  })
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 6).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: track, roughness: 0.85 }))
  floor.position.set(0, 0.012, 3.5)
  g.add(floor)

  return {
    group: g,
    door,
    update: (t) => {
      flames.forEach((f, i) => f.scale.set(1, 0.85 + 0.25 * Math.abs(Math.sin(t * (7 + i) + i * 2)), 1))
      fires.forEach((l, i) => {
        l.intensity = 5 + 1.5 * Math.sin(t * 13 + i * 3) * Math.sin(t * 7.3)
      })
    },
  }
}

// ——— La Galerie des Innovations: brushed steel panels over glowing circuitry, light portal, LED screen ———
function tech(name: string): Facade {
  const g = new THREE.Group()
  const circuit = drawnTex('circuit', 512, (c, s) => {
    c.fillStyle = '#000'
    c.fillRect(0, 0, s, s)
    c.strokeStyle = '#fff'
    c.fillStyle = '#fff'
    c.lineWidth = 3
    for (let i = 0; i < 70; i++) {
      let x = Math.floor(hash(i, 1, 9) * 32) * 16
      let y = Math.floor(hash(i, 2, 9) * 32) * 16
      c.beginPath()
      c.moveTo(x, y)
      for (let k = 0; k < 4; k++) {
        if (hash(i, k, 7) > 0.5) x += (hash(i, k, 5) > 0.5 ? 1 : -1) * 64
        else y += (hash(i, k, 6) > 0.5 ? 1 : -1) * 64
        c.lineTo(x, y)
      }
      c.stroke()
      c.beginPath()
      c.arc(x, y, 6, 0, Math.PI * 2)
      c.fill()
    }
  })
  const backing = new THREE.MeshStandardMaterial({ color: 0x07090c, metalness: 0.6, roughness: 0.4, emissive: 0x38d6ff, emissiveMap: circuit, emissiveIntensity: LIGHTING.backlight })
  g.add(box(14, TOP - 0.4, 0.2, backing, 0, (TOP + 0.4) / 2, 0.1))
  const steel = M.brushed(0x7d848d)
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 4; j++) {
      const x = -6 + i * 2
      const y = 1.65 + j * 2.5
      if (Math.abs(x) < 3 && y < 7.4) continue // light portal
      if (Math.abs(x) < 5 && y > 7.4) continue // LED screen and lit name
      g.add(box(1.88, 2.38, 0.14, steel, x, y, 0.27))
    }

  // Portal: steel frame lined with light, frosted glass sliding doors glowing from inside.
  const frame = M.brushed(0xa9b0b8)
  g.add(box(0.5, 6.8, 0.7, frame, -2.55, 3.8, 0.35), box(0.5, 6.8, 0.7, frame, 2.55, 3.8, 0.35), box(5.6, 0.5, 0.7, frame, 0, 7.2, 0.35))
  const strip = M.light(0x38d6ff, 2.2)
  g.add(box(0.06, 6.4, 0.06, strip, -2.27, 3.6, 0.65), box(0.06, 6.4, 0.06, strip, 2.27, 3.6, 0.65), box(4.6, 0.06, 0.06, strip, 0, 6.92, 0.65))
  const door = new THREE.Group()
  door.add(box(4.5, 6.5, 0.05, M.light(0x8fd9ff, 0.2), 0, 3.65, 0.24))
  for (const s of [-1, 1]) {
    door.add(box(2.2, 6.4, 0.04, M.glass(0xd6f2ff), s * 1.12, 3.6, 0.4))
    door.add(box(0.04, 6.4, 0.08, M.metal(0xdde3ea, 0.15), s * 0.03, 3.6, 0.42))
  }
  g.add(door)

  // Wide LED screen with scrolling data, and the exhibition name in white light above the door.
  const data = drawnTex('ledData', 1024, (c, s) => {
    c.fillStyle = '#02060a'
    c.fillRect(0, 0, s, s)
    for (let i = 0; i < 64; i++) {
      const h = (0.2 + 0.7 * hash(i, 3, 2)) * s * 0.5
      c.fillStyle = `hsla(${190 + hash(i, 1, 4) * 40}, 90%, 60%, 0.9)`
      c.fillRect(i * (s / 64) + 2, s * 0.55 - h, s / 64 - 4, h)
    }
    c.strokeStyle = '#ff4fd8'
    c.lineWidth = 6
    c.beginPath()
    for (let x = 0; x <= s; x += 16) c.lineTo(x, s * 0.75 + Math.sin(x * 0.03) * 60 * Math.cos(x * 0.011))
    c.stroke()
  })
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 1.4), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: data, emissiveIntensity: 0.55, roughness: 0.7 }))
  screen.position.set(0, 8.5, 0.36)
  g.add(box(9.9, 1.7, 0.2, frame, 0, 8.5, 0.24), screen)
  const title = sign(twoLines(name), 9, 0.9, { fg: '#e8f8ff', glow: LIGHTING.textGlow, font: `600 SIZEpx 'Helvetica Neue', Helvetica, Arial, sans-serif` })
  title.position.set(0, 9.9, 0.4)
  g.add(title)

  // Two floating wireframe icosahedra, and light lines on the floor leading to the door.
  const holo = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0x38d6ff, emissiveIntensity: 3, wireframe: true })
  const orbs = [-5, 5].map((x) => {
    const o = new THREE.Mesh(new THREE.IcosahedronGeometry(0.7, 1), holo)
    o.position.set(x, 6.5, 1.6)
    o.userData.noCast = true
    g.add(o)
    return o
  })
  for (const x of [-1.6, 1.6]) g.add(box(0.05, 0.01, 6, M.light(0x38d6ff, 2.5), x, 0.006, 3.6))
  g.add(pointLight(0x5fdcff, 2.5, 10, 0, 3, 3))
  return {
    group: g,
    door,
    update: (t) => {
      data.offset.x = t * 0.04
      orbs.forEach((o, i) => {
        o.rotation.set(t * 0.3, t * (0.5 + i * 0.2), 0)
        o.position.y = 6.5 + Math.sin(t + i * 2) * 0.15
      })
    },
  }
}

// ——— Le Palais des Légendes Automobiles: black granite showroom, chrome portal, lit glazing ———
function automobile(name: string): Facade {
  const g = new THREE.Group()
  g.add(box(14, TOP - 0.4, 0.4, M.marble(0x161719, 0x5b5e64, 7), 0, (TOP + 0.4) / 2, 0.2))
  const chrome = M.metal(0xe6e8ec, 0.08)
  const steel = M.brushed(0x9aa1a9)
  // Two tall glazed showroom windows lit from inside.
  for (const sx of [-1, 1]) {
    const cx = sx * 4.6
    g.add(box(4.2, 6.2, 0.02, M.light(0xffe6c4, 0.18), cx, 3.7, 0.41))
    g.add(box(4.2, 6.2, 0.02, M.glass(0xcfd8de), cx, 3.7, 0.5))
    for (let i = 0; i <= 3; i++) g.add(box(0.07, 6.2, 0.12, steel, cx - 2.1 + i * 1.4, 3.7, 0.52))
    for (let j = 0; j <= 2; j++) g.add(box(4.2, 0.07, 0.12, steel, cx, 0.6 + j * 3.1, 0.52))
  }
  // Stepped chrome portal (three nested frames) around smoked-glass doors.
  for (let k = 0; k < 3; k++) {
    const w = 3.4 + k * 0.55
    const h = 6.0 + k * 0.32
    const d = 0.18 + k * 0.12
    g.add(box(0.2, h, d, chrome, -w / 2, 0.4 + h / 2, 0.4 + d / 2), box(0.2, h, d, chrome, w / 2, 0.4 + h / 2, 0.4 + d / 2), box(w + 0.2, 0.2, d, chrome, 0, 0.4 + h, 0.4 + d / 2))
  }
  const door = new THREE.Group()
  door.add(box(3.2, 5.9, 0.03, M.light(0xffe9cc, 0.12), 0, 3.35, 0.42))
  door.add(leaves(3.2, 5.9, M.glass(0x30363d), chrome, 0.47).translateY(0.4))
  g.add(door)
  // Cantilevered steel canopy with downlights (no spot: it blew out on the chrome portal), and backlit brushed-metal lettering above.
  g.add(box(7.6, 0.25, 2.8, steel, 0, 7.35, 1.6))
  for (const x of [-2.7, -0.9, 0.9, 2.7]) g.add(cyl(0.12, 0.12, 0.02, M.light(0xfff4e0, 1.2), x, 7.22, 2.3, 24))
  const title = sign(twoLines(name), 10, 1.4, { fg: '#d9dde2', metal: true, glow: 0.25, font: `500 SIZEpx 'Didot', 'Bodoni 72', Georgia, serif` })
  // Stands on the canopy's front edge: flat on the wall, the 2.8 m canopy hid it from the corridor's eye height.
  title.position.set(0, 8.25, 2.85)
  g.add(title)
  g.add(box(13.6, 0.04, 0.04, M.light(0xffffff, 2.5), 0, 10.1, 0.45)) // LED line under the cornice
  return { group: g, door }
}

// ——— La Galerie des Arts Sucrés: pâtisserie shopfront, striped awning, chocolate-glazed arch, giant cookie ———
function cookie(name: string): Facade {
  const g = new THREE.Group()
  const walnut = M.wood(0x4e2d17)
  const biscuit = M.stone(0xd9a86c)
  const chocolate = new THREE.MeshStandardMaterial({ color: 0x3a1d0e, roughness: 0.18 })
  g.add(box(14, TOP - 0.4, 0.4, M.plaster(0xf2e4cc), 0, (TOP + 0.4) / 2, 0.2))
  g.add(box(14, 1.1, 0.5, walnut, 0, 0.95, 0.25)) // panelled base
  for (const x of [-6.6, -2.4, 2.4, 6.6]) g.add(box(0.6, 9.4, 0.55, biscuit, x, 5.1, 0.27)) // biscuit-stone pilasters

  // Display windows with shelves of cookies, lit warm from inside.
  const doughTex = drawnTex('doughChips', 256, (c, s) => {
    c.fillStyle = '#c98f4e'
    c.fillRect(0, 0, s, s)
    for (let i = 0; i < 14; i++) {
      c.fillStyle = '#3b1f10'
      c.beginPath()
      c.ellipse(s * hash(i, 1, 3), s * hash(i, 2, 3), 14, 10, i, 0, Math.PI * 2)
      c.fill()
    }
  })
  const doughTop = new THREE.MeshStandardMaterial({ map: doughTex, roughness: 0.8, bumpMap: doughTex, bumpScale: 2 })
  for (const sx of [-1, 1]) {
    const cx = sx * 4.5
    g.add(box(3.4, 3.4, 0.02, M.light(0xffd9a8, LIGHTING.backlight), cx, 3.2, 0.41))
    for (const [w, h, x, y] of [[3.6, 0.16, 0, 1.5], [3.6, 0.16, 0, 4.9], [0.16, 3.6, -1.75, 3.2], [0.16, 3.6, 1.75, 3.2]] as const) g.add(box(w, h, 0.25, walnut, cx + x, y, 0.5))
    for (const y of [1.6, 2.7, 3.8]) {
      g.add(box(3.3, 0.05, 0.4, walnut, cx, y, 0.6))
      for (let i = 0; i < 5; i++) {
        const ck = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.23, 0.05, 32), [walnut, doughTop, walnut])
        ck.position.set(cx - 1.3 + i * 0.65, y + 0.25, 0.62)
        ck.rotation.x = Math.PI / 2 - 0.25
        g.add(ck)
      }
    }
    g.add(box(3.3, 3.3, 0.02, M.glass(0xfff4e6), cx, 3.2, 0.8))
  }

  // Arched door with a chocolate glaze dripping from the arch.
  const door = new THREE.Group()
  door.add(recess(2.6, 3.2, 0.41, M.light(0xffcf9a, LIGHTING.backlight)).translateY(0.4))
  door.add(leaves(2.5, 3.2, chocolate, M.metal(0xc9a24a, 0.2), 0.45).translateY(0.4))
  g.add(door)
  const ring = archRing(2.6, 0.36, 0.35, biscuit).translateY(3.6).translateZ(0.4)
  g.add(ring)
  for (let i = 0; i <= 16; i++) {
    const a = (i / 16) * Math.PI
    const len = 0.15 + 0.45 * hash(i, 4, 2)
    const drip = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, len, 6, 12), chocolate)
    drip.position.set(Math.cos(a) * 1.66, 3.6 + Math.sin(a) * 1.66 - len / 2, 0.8)
    g.add(drip)
  }
  g.add(new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.09, 12, 48, Math.PI), chocolate).translateY(3.6).translateZ(0.8))

  // Striped awning across the shopfront, with a scalloped valance.
  const stripes = drawnTex('awning', 512, (c, s) => {
    for (let i = 0; i < 16; i++) {
      c.fillStyle = i % 2 ? '#f4ead8' : '#6b3a1f'
      c.fillRect((i * s) / 16, 0, s / 16, s)
    }
  })
  const canvas = new THREE.MeshStandardMaterial({ map: stripes, roughness: 0.9, side: THREE.DoubleSide })
  const awning = new THREE.Mesh(new THREE.PlaneGeometry(13, 1.8).translate(0, -0.9, 0), canvas)
  awning.rotation.x = -1.05
  awning.position.set(0, 5.9, 0.45)
  g.add(awning)
  for (let i = 0; i < 22; i++) {
    const v = new THREE.Mesh(new THREE.CircleGeometry(0.3, 16, Math.PI, Math.PI), canvas)
    v.position.set(-6.3 + i * 0.6, 5.0, 2.02)
    g.add(v)
  }

  // Giant cookie medallion in a gilded frame, and the name in gold on a chocolate band.
  const medal = cookieMesh(1.1)
  medal.rotation.x = Math.PI / 2
  medal.position.set(0, 7.6, 0.75)
  g.add(medal, new THREE.Mesh(new THREE.TorusGeometry(1.28, 0.1, 16, 64), M.metal(0xc9a24a, 0.2)).translateY(7.6).translateZ(0.6))
  g.add(box(10, 1.0, 0.2, chocolate, 0, 9.65, 0.5))
  const title = sign(twoLines(name), 9.4, 0.9, { fg: '#e7c46a', metal: true, font: `italic 600 SIZEpx 'Didot', Georgia, serif` })
  title.position.set(0, 9.65, 0.61)
  g.add(title)

  // Brass lanterns with warm light.
  for (const x of [-2.4, 2.4]) {
    g.add(cyl(0.16, 0.12, 0.45, M.light(0xffc777, 3), x, 4.2, 1.0, 16))
    g.add(cyl(0.2, 0.2, 0.05, M.metal(0xc9a24a, 0.25), x, 4.45, 1.0, 16), box(0.05, 0.05, 0.6, M.metal(0xc9a24a, 0.25), x, 4.45, 0.7))
    g.add(pointLight(0xffb066, 3, 8, x, 4.2, 1.4))
  }
  return { group: g, door }
}

// ——— Le Palais des Jeux: black & gold marble, velvet curtains, marquee lights, giant cards and dice ———
function casino(_name: string): Facade {
  const g = new THREE.Group()
  const gold = M.metal(0xd4af37, 0.18)
  const blackMarble = M.marble(0x111111, 0xb8953a, 11)
  g.add(box(14, TOP - 0.4, 0.4, blackMarble, 0, (TOP + 0.4) / 2, 0.2))
  for (const x of [-6.2, -3.1, 3.1, 6.2]) {
    const c = column(9.6, 0.36, gold, gold)
    c.position.set(x, 0.4, 0.6)
    g.add(c)
  }
  // Lacquered red doors studded with gold, in a gold frame.
  const door = new THREE.Group()
  door.add(leaves(3.2, 5.6, new THREE.MeshStandardMaterial({ color: 0x6d0c16, roughness: 0.15, metalness: 0.1 }), gold, 0.45).translateY(0.4))
  const studs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 10, 8), gold, 2 * 4 * 9)
  const m4 = new THREE.Matrix4()
  let n = 0
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++) for (let j = 0; j < 9; j++) studs.setMatrixAt(n++, m4.makeTranslation(s * (0.3 + i * 0.36), 0.9 + j * 0.6, 0.56))
  door.add(studs)
  g.add(door)
  g.add(box(0.25, 6.0, 0.3, gold, -1.72, 3.4, 0.5), box(0.25, 6.0, 0.3, gold, 1.72, 3.4, 0.5), box(3.7, 0.25, 0.3, gold, 0, 6.4, 0.5))

  // Marquee of bulbs around the door, chasing in two alternating sets.
  const bulbA = new THREE.MeshStandardMaterial({ color: 0x221a0a, emissive: 0xffd88a, emissiveIntensity: 4 })
  const bulbB = bulbA.clone()
  const pts: THREE.Vector3[] = []
  for (let y = 0.7; y <= 6.8; y += 0.32) pts.push(new THREE.Vector3(-2.15, y, 0.62), new THREE.Vector3(2.15, y, 0.62))
  for (let x = -2.15; x <= 2.16; x += 0.32) pts.push(new THREE.Vector3(x, 6.85, 0.62))
  const sets = [bulbA, bulbB].map((m, k) => {
    const sel = pts.filter((_, i) => i % 2 === k)
    const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 12, 8), m, sel.length)
    sel.forEach((p, i) => im.setMatrixAt(i, m4.makeTranslation(p.x, p.y, p.z)))
    im.userData.noCast = true
    g.add(im)
    return m
  })

  // Red velvet curtains drawn back on each side of the door, on a gold rod.
  const velvet = M.velvet(0x7a0c18)
  for (const s of [-1, 1]) {
    const geo = new THREE.PlaneGeometry(1.3, 6.4, 32, 8)
    const p = geo.attributes.position!
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i)
      const y = p.getY(i)
      const gather = 0.55 + 0.45 * Math.min(1, Math.abs(y + 1.2) / 2) // pinched by the tie-back
      p.setXYZ(i, x * gather, y, 0.08 * Math.sin(x * 22) + 0.04)
    }
    geo.computeVertexNormals()
    const curtain = new THREE.Mesh(geo, velvet)
    curtain.position.set(s * 2.75, 3.75, 0.68)
    g.add(curtain)
    // Ring threaded on the rod (axis along it), hanging so the rod rests against its inner top: 7.0 + 0.05 - 0.16.
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.04, 8, 16), gold)
    ring.rotation.y = Math.PI / 2
    ring.position.set(s * 2.3, 6.89, 0.75) // on the curtain's inner edge: its centre is behind the column
    g.add(ring)
  }
  g.add(cyl(0.05, 0.05, 6.8, gold, 0, 7.0, 0.75).rotateZ(Math.PI / 2))

  // Giant playing cards fanned above the door.
  const ranks: [string, string, string][] = [['10', '♠', '#111'], ['J', '♣', '#111'], ['Q', '♦', '#b3121f'], ['K', '♥', '#b3121f'], ['A', '♠', '#111']]
  ranks.forEach(([r, s, col], i) => {
    const tex = drawnTex(`card${r}${s}`, 512, (c, sz) => {
      c.fillStyle = '#f8f4ea'
      c.fillRect(0, 0, sz, sz)
      c.strokeStyle = '#c9a24a'
      c.lineWidth = 10
      c.strokeRect(20, 20, sz - 40, sz - 40)
      c.fillStyle = col
      c.textAlign = 'center'
      c.font = 'bold 90px Georgia'
      c.fillText(r, 80, 120)
      c.font = '70px Georgia'
      c.fillText(s, 80, 190)
      c.font = '260px Georgia'
      c.fillText(s, sz / 2, sz / 2 + 90)
    })
    const card = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.5, 0.03), [M.matte(0xf8f4ea), M.matte(0xf8f4ea), M.matte(0xf8f4ea), M.matte(0xf8f4ea), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.3 }), M.matte(0x7a0c18)])
    const pivot = new THREE.Group()
    pivot.position.set(0, 7.4, 0.7 + i * 0.03)
    pivot.rotation.z = (2 - i) * 0.32
    card.position.y = 1.0
    pivot.add(card)
    g.add(pivot)
  })
  const title = sign('CASINO', 9.5, 1.2, { fg: '#e9c86a', metal: true, glow: 0.35 }) // short marquee name; rooms.json keeps the full one
  title.position.set(0, 9.75, 0.42)
  g.add(title)

  // Two giant dice on black marble plinths.
  for (const s of [-1, 1]) {
    g.add(box(1.5, 1.1, 1.5, blackMarble, s * 4.65, 0.55, 2.0))
    const d = die(1.0)
    d.position.set(s * 4.65, 1.62, 2.0)
    d.rotation.set(0.2 * s, 0.6 * s, 0.1)
    g.add(d)
  }
  const [s1, t1] = spot(0xffd9a0, 20, new THREE.Vector3(0, 9.8, 5), new THREE.Vector3(0, 6.5, 0.5), 0.45)
  return {
    group: g,
    door,
    update: (t) => {
      const on = Math.floor(t * 3) % 2
      sets[0]!.emissiveIntensity = on ? 3 : 0.3
      sets[1]!.emissiveIntensity = on ? 0.3 : 3
    },
  }
}

// ——— Le Musée des Commodités: metro tiles, enamel signs, brass plumbing portal, columns crowned by paper rolls ———
function toilets(name: string): Facade {
  const g = new THREE.Group()
  const brass = M.metal(0xc9a24a, 0.18)
  g.add(box(14, 7.6, 0.3, M.tiles(0xf3f5f5, 0xb7bdc0, 8, 2), 0, 6.6, 0.15))
  g.add(box(14, 2.4, 0.36, M.tiles(0x2b5f8f, 0xdfe6ea, 10, 1), 0, 1.6, 0.18))
  const checker = drawnTex('checker', 256, (c, s) => {
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
      c.fillStyle = (i + j) % 2 ? '#111' : '#f2f2f0'
      c.fillRect((i * s) / 8, (j * s) / 8, s / 8, s / 8)
    }
  })
  g.add(box(14, 0.4, 0.4, new THREE.MeshStandardMaterial({ map: checker, roughness: 0.15 }), 0, 2.95, 0.2))

  // Frosted glass door with a chrome push plate.
  const door = new THREE.Group()
  door.add(box(3.0, 5.2, 0.03, M.light(0xeaf4ff, LIGHTING.backlight), 0, 3.0, 0.31))
  door.add(leaves(3.0, 5.2, new THREE.MeshStandardMaterial({ color: 0xe4edf2, roughness: 0.35, transparent: true, opacity: 0.82 }), M.metal(0xe6e8ec, 0.1), 0.36).translateY(0.4))
  g.add(door)
  // Brass plumbing portal: pipes, elbows, valve wheel and pressure gauges.
  const r = 0.09
  g.add(cyl(r, r, 5.6, brass, -1.95, 3.2, 0.55, 24), cyl(r, r, 5.6, brass, 1.95, 3.2, 0.55, 24))
  g.add(cyl(r, r, 3.3, brass, 0, 6.3, 0.55, 24).rotateZ(Math.PI / 2))
  for (const s of [-1, 1]) {
    const elbow = new THREE.Mesh(new THREE.TorusGeometry(0.3, r, 12, 16, Math.PI / 2), brass)
    elbow.position.set(s * 1.65, 6.0, 0.55)
    elbow.rotation.z = s > 0 ? 0 : Math.PI / 2
    g.add(elbow)
    g.add(cyl(0.14, 0.14, 0.12, brass, s * 1.95, 0.5, 0.55, 24)) // floor flange
    const gauge = cyl(0.24, 0.24, 0.1, brass, s * 1.95, 3.6, 0.72).rotateX(Math.PI / 2)
    g.add(gauge, cyl(0.2, 0.2, 0.02, M.ceramic(), s * 1.95, 3.6, 0.78).rotateX(Math.PI / 2))
    g.add(box(0.02, 0.17, 0.01, M.matte(0x111111), s * 1.95, 3.66, 0.8).rotateZ(-0.6 * s))
  }
  const wheel = new THREE.Group().add(new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.045, 12, 32), M.metal(0xb02a2a, 0.3)))
  for (let i = 0; i < 4; i++) wheel.add(box(0.72, 0.04, 0.04, M.metal(0xb02a2a, 0.3)).rotateZ((i * Math.PI) / 4))
  wheel.position.set(0, 6.3, 0.8)
  g.add(wheel, cyl(0.06, 0.06, 0.3, brass, 0, 6.3, 0.65).rotateX(Math.PI / 2))

  // Marble columns crowned with a giant toilet-paper roll, a sheet hanging down.
  for (const x of [-4.7, 4.7]) {
    const c = column(6.0, 0.32)
    c.position.set(x, 0.4, 0.9)
    g.add(c)
    g.add(cyl(0.62, 0.62, 0.7, M.matte(0xfbfaf6, 0.95), x, 6.75, 0.9), cyl(0.18, 0.18, 0.72, M.matte(0x8a6a48, 0.8), x, 6.75, 0.9))
    g.add(box(0.7, 1.1, 0.01, M.matte(0xfbfaf6, 0.95), x, 6.1, 1.53))
  }
  // Blue enamel signs: the name, and the WC pictograms above the door.
  const title = sign(twoLines(name), 9.2, 1.6, { fg: '#ffffff', bg: '#1f4e8c', border: '#ffffff' })
  title.position.set(0, 8.85, 0.32)
  g.add(title)
  const picto = drawnTex('wcPicto', 256, (c, s) => {
    c.fillStyle = '#1f4e8c'
    c.fillRect(0, 0, s, s)
    c.fillStyle = '#fff'
    for (const [x, dress] of [[0.3, false], [0.7, true]] as const) {
      c.beginPath()
      c.arc(s * x, s * 0.25, s * 0.07, 0, Math.PI * 2)
      c.fill()
      if (dress) {
        c.beginPath()
        c.moveTo(s * x, s * 0.36)
        c.lineTo(s * (x + 0.12), s * 0.68)
        c.lineTo(s * (x - 0.12), s * 0.68)
        c.fill()
      } else c.fillRect(s * (x - 0.07), s * 0.36, s * 0.14, s * 0.32)
      c.fillRect(s * (x - 0.05), s * 0.68, s * 0.04, s * 0.18)
      c.fillRect(s * (x + 0.01), s * 0.68, s * 0.04, s * 0.18)
    }
    c.fillRect(s * 0.49, s * 0.15, s * 0.02, s * 0.75)
  })
  g.add(new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshStandardMaterial({ map: picto, roughness: 0.6 })).translateY(7.0).translateZ(0.32))

  // A small marble fountain with a dripping brass tap.
  g.add(new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.45, 0.02], [0.5, 0.3], [0.46, 0.32]].map(([a, b]) => new THREE.Vector2(a, b)), 32), M.marble()).translateX(6.1).translateY(1.0).translateZ(0.7))
  g.add(cyl(0.06, 0.06, 0.4, brass, 6.1, 2.0, 0.5).rotateX(Math.PI / 2), cyl(0.04, 0.04, 0.12, brass, 6.1, 1.92, 0.68))
  const drop = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8).scale(1, 1.4, 1), M.glass(0xcfe8ff))
  drop.position.set(6.1, 1.8, 0.68)
  drop.userData.dynamic = true
  g.add(drop)
  g.add(pointLight(0xf2f8ff, 3, 10, 0, 5, 3))
  return {
    group: g,
    door,
    update: (t) => {
      drop.position.y = 1.8 - ((t * 0.7) % 1) * 0.5
    },
  }
}

// ——— Le Musée de la Culture Internet: glitching voxel mosaic, CRT-screen door, giant cursor, speech bubble ———
function memes(_name: string): Facade {
  const g = new THREE.Group()
  g.add(box(14, TOP - 0.4, 0.2, M.matte(0x16131f, 0.8), 0, (TOP + 0.4) / 2, 0.1))
  // Pixel wall: a heart and a smiley in 0.5 m cubes, leaving room for the door.
  const cols = 28
  const rows = 20
  const cell = 0.5
  const cells: [number, number, THREE.Color][] = []
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) {
      const x = -6.75 + i * cell
      const y = 0.65 + j * cell
      if (Math.abs(x) < 3.1 && y < 7.6) continue
      let c = new THREE.Color((i + j) % 2 ? 0x2b2546 : 0x241f3b).lerp(new THREE.Color(0x3b2a5e), j / rows)
      const hx = (x + 4.9) / 1.4
      const hy = (y - 4.3) / 1.4
      if (Math.pow(hx * hx + hy * hy - 1, 3) - hx * hx * hy * hy * hy <= 0) c = new THREE.Color(0xff4fd8)
      const sx = x - 4.9
      const sy = y - 4.3
      const d = Math.hypot(sx, sy)
      if (d < 1.7) {
        c = new THREE.Color(0xffc83a)
        if (Math.hypot(Math.abs(sx) - 0.6, sy - 0.5) < 0.3 || (d > 0.8 && d < 1.2 && sy < -0.2)) c = new THREE.Color(0x2a1a08)
      }
      if (y > 9.3) c = new THREE.Color(j % 2 ? 0x38d6ff : 0xff4fd8).multiplyScalar(0.6 + 0.4 * hash(i, j, 3))
      cells.push([x, y, c])
    }
  const vox = new THREE.InstancedMesh(new THREE.BoxGeometry(cell * 0.94, cell * 0.94, cell * 0.94), new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.1 }), cells.length)
  vox.userData.dynamic = true // rows glitch forward: kept out of the baked shadow map
  const m4 = new THREE.Matrix4()
  cells.forEach(([x, y, c], k) => {
    vox.setMatrixAt(k, m4.makeTranslation(x, y, 0.45))
    vox.setColorAt(k, c)
  })
  g.add(vox)

  // The door is an old CRT screen inviting you in.
  const beige = M.matte(0xd8d0bc, 0.45)
  g.add(box(0.55, 7.0, 0.9, beige, -2.75, 3.9, 0.45), box(0.55, 7.0, 0.9, beige, 2.75, 3.9, 0.45), box(6.05, 0.55, 0.9, beige, 0, 7.12, 0.45), box(6.05, 0.9, 0.9, beige, 0, 0.85, 0.45))
  g.add(cyl(0.06, 0.06, 0.04, M.light(0x30ff70, 4), 2.1, 0.85, 0.92, 12).rotateX(Math.PI / 2))
  const crt = drawnTex('crt', 512, (c, s) => {
    c.fillStyle = '#031a0c'
    c.fillRect(0, 0, s, s)
    for (let y = 0; y < s; y += 4) {
      c.fillStyle = 'rgba(0,0,0,0.5)'
      c.fillRect(0, y, s, 2)
    }
    c.fillStyle = '#41ff7a'
    c.font = 'bold 54px Courier New, monospace'
    c.fillText('> ENTRER_', 40, s * 0.45)
    c.font = '30px Courier New, monospace'
    c.fillText('chargement du lol... 99%', 40, s * 0.58)
  })
  const screenMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: crt, emissiveIntensity: 0.7, roughness: 0.6 })
  const door = new THREE.Group()
  door.add(new THREE.Mesh(new THREE.PlaneGeometry(4.95, 5.7), screenMat).translateY(4.15).translateZ(0.55))
  g.add(door)

  // Speech bubble with the exhibition name, a loading bar, and a giant hovering cursor.
  const bubble = new THREE.Shape().moveTo(-4.6, -0.9).lineTo(-0.4, -0.9).lineTo(-0.9, -1.5).lineTo(0.4, -0.9).lineTo(4.6, -0.9).lineTo(4.6, 0.9).lineTo(-4.6, 0.9).closePath()
  const bub = new THREE.Mesh(new THREE.ExtrudeGeometry(bubble, { depth: 0.15, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 3 }), M.ceramic(0xffffff))
  bub.position.set(0, 9.2, 0.75)
  g.add(bub)
  const title = sign('ARCADE', 8.8, 1.5, { fg: '#111', font: `900 SIZEpx Impact, 'Arial Black', sans-serif` }) // short marquee name; rooms.json keeps the full one
  title.position.set(0, 9.2, 0.99)
  g.add(title)
  g.add(box(4.2, 0.32, 0.1, M.matte(0x111111), 0, 7.75, 0.95))
  const bar = box(1, 0.2, 0.06, M.light(0x38d6ff, 3), 0, 7.75, 1.02)
  g.add(bar)
  const pointer = buildModel.cursor().object
  pointer.scale.setScalar(3.2)
  pointer.rotation.z = 0.5
  pointer.position.set(3.6, 3.2, 1.6)
  pointer.userData.dynamic = true
  g.add(pointer)
  g.add(box(13.9, 0.06, 0.06, M.light(0xff4fd8, 3), 0, 10.32, 0.6), box(0.06, 10, 0.06, M.light(0x38d6ff, 3), -6.97, 5.4, 0.6), box(0.06, 10, 0.06, M.light(0x38d6ff, 3), 6.97, 5.4, 0.6))
  g.add(pointLight(0xff6fe0, 3, 9, -3, 4, 3), pointLight(0x5fdcff, 3, 9, 3, 4, 3))

  // Glitch: every few frames one row of pixels jumps forward, then settles back.
  let glitchRow = -1
  return {
    group: g,
    door,
    update: (t) => {
      bar.scale.x = 0.05 + ((t * 0.25) % 1) * 4
      bar.position.x = -2.05 + bar.scale.x / 2
      pointer.position.y = 3.2 + Math.sin(t * 1.6) * 0.15
      screenMat.emissiveIntensity = 0.7 + 0.08 * Math.sin(t * 40) * Math.sin(t * 3)
      const row = Math.floor(t * 6) % 40 < 3 ? Math.floor(hash(Math.floor(t * 6), 1, 2) * rows) : -1
      if (row === glitchRow) return
      cells.forEach(([x, y], k) => {
        const j = Math.round((y - 0.65) / cell)
        const shift = j === row ? 0.2 + 0.5 * hash(k, j, 9) : 0
        vox.setMatrixAt(k, m4.makeTranslation(x + (j === row ? 0.1 : 0), y, 0.45 + shift))
      })
      vox.instanceMatrix.needsUpdate = true
      glitchRow = row
    },
  }
}

export const facades: Record<FacadeKind, (name: string) => Facade> = { sports, tech, automobile, cookie, casino, toilets, memes }
