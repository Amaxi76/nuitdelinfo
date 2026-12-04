import * as THREE from 'three'
import { M, drawnTex } from './materials'
import type { Model } from './models'

// Full-size vehicles for the automobile showroom. Units are metres; x = length (front at +x), y = up,
// ground at y = 0, right side at +z. update(t, active) animates parts; active = hovered or selected.

type P = [number, number]
const PI = Math.PI

function mesh(geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) {
  const me = new THREE.Mesh(geo, m)
  me.position.set(x, y, z)
  return me
}
const boxM = (w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z)

// Car body from its side profile. `top` runs from the rear bottom, over the roof, to the front bottom (x growing);
// the sill line comes back at height `sill` with an arch cut above each wheel. Extruded across `width`, edges rounded.
function body(top: P[], width: number, sill: number, arches: { x: number; r: number; y: number }[], m: THREE.Material, bevel = 0.08) {
  const s = new THREE.Shape()
  s.moveTo(...top[0]!)
  for (const p of top.slice(1)) s.lineTo(...p)
  for (const a of [...arches].sort((p, q) => q.x - p.x)) {
    s.lineTo(a.x + a.r, sill)
    for (let i = 0; i <= 14; i++) {
      const th = (i / 14) * PI
      s.lineTo(a.x + a.r * Math.cos(th), Math.max(sill, a.y + a.r * Math.sin(th)))
    }
    s.lineTo(a.x - a.r, sill)
  }
  s.closePath()
  const d = width - 2 * bevel
  const geo = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.7, bevelSegments: 4, curveSegments: 4 })
  geo.translate(0, 0, -d / 2)
  return new THREE.Mesh(geo, m)
}

// Flat panel laid along the profile between a and b (a.x < b.x), e.g. a windscreen; normal points up/outward.
function pane(a: P, b: P, w: number, m: THREE.Material) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1])
  const me = new THREE.Mesh(new THREE.PlaneGeometry(len, w).rotateX(-PI / 2), m)
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0])
  me.position.set((a[0] + b[0]) / 2 - Math.sin(ang) * 0.012, (a[1] + b[1]) / 2 + Math.cos(ang) * 0.012, 0)
  me.rotation.z = ang
  return me
}

// Side window outline on both flanks (z = ±z).
function sideGlass(pts: P[], z: number, m: THREE.Material) {
  const geo = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))))
  const left = mesh(geo, m, 0, 0, -z - 0.004)
  left.scale.z = -1 // mirrored so it faces outward
  return [mesh(geo, m, 0, 0, z + 0.004), left]
}

const rimTex = (spokes: number) =>
  drawnTex(`rim${spokes}`, 256, (g, s) => {
    g.fillStyle = '#1b1c1f'
    g.fillRect(0, 0, s, s)
    g.translate(s / 2, s / 2)
    g.fillStyle = '#d9dde2'
    g.beginPath()
    g.arc(0, 0, s * 0.49, 0, 2 * PI)
    g.arc(0, 0, s * 0.43, 0, 2 * PI, true)
    g.fill()
    for (let i = 0; i < spokes; i++) {
      g.save()
      g.rotate((i * 2 * PI) / spokes)
      g.fillRect(-s * (spokes > 6 ? 0.018 : 0.04), s * 0.07, s * (spokes > 6 ? 0.036 : 0.08), s * 0.37)
      g.restore()
    }
    g.beginPath()
    g.arc(0, 0, s * 0.11, 0, 2 * PI)
    g.fill()
  })

// Tyre + rim, axle along z. Spin it with rotation.z.
function wheel(r: number, w: number, spokes = 5, rimScale = 0.68) {
  const g = new THREE.Group()
  g.add(mesh(new THREE.CylinderGeometry(r, r, w, 40).rotateX(PI / 2), M.matte(0x141414, 0.85)))
  g.add(mesh(new THREE.TorusGeometry(r - w * 0.12, w * 0.14, 8, 40), M.matte(0x141414, 0.85), 0, 0, w / 2 - w * 0.05))
  g.add(mesh(new THREE.TorusGeometry(r - w * 0.12, w * 0.14, 8, 40), M.matte(0x141414, 0.85), 0, 0, -w / 2 + w * 0.05))
  const rim = new THREE.MeshStandardMaterial({ map: rimTex(spokes), metalness: 0.85, roughness: 0.3 })
  for (const side of [1, -1]) {
    const disc = mesh(new THREE.CircleGeometry(r * rimScale, 32), rim, 0, 0, side * (w / 2 + 0.004))
    if (side < 0) disc.rotation.y = PI
    g.add(disc)
  }
  return g
}

function wheels(g: THREE.Object3D, at: [x: number, z: number][], r: number, w: number, spokes?: number) {
  return at.map(([x, z]) => {
    const wh = wheel(r, w, spokes)
    wh.position.set(x, r, z)
    g.add(wh)
    return wh
  })
}

const glow = (color: number, intensity: number) => new THREE.MeshStandardMaterial({ color: 0x111111, emissive: color, emissiveIntensity: intensity })
const additive = (color: number, opacity: number) =>
  new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
const tinted = () => M.matte(0x0b0e12, 0.06)

// Smooth approach to a target, frame-rate independent.
function easer() {
  let last = 0
  return (cur: number, target: number, t: number, rate = 3) => {
    const dt = Math.min(0.1, Math.max(0, t - last))
    last = t
    return cur + (target - cur) * Math.min(1, dt * rate)
  }
}

// ——— Toyota GR Supra (A90): long bonnet, double-bubble roof, ducktail. Headlights greet the visitor. ———
export function supra(): Model {
  const g = new THREE.Group()
  const W = 1.85
  const wb = 1.235
  const r = 0.34
  const top: P[] = [[-2.19, 0.3], [-2.22, 0.56], [-2.17, 0.86], [-2.09, 0.98], [-1.62, 0.96], [-1.05, 1.19], [-0.35, 1.29], [0.15, 1.27], [0.85, 0.95], [1.55, 0.8], [2.0, 0.68], [2.2, 0.52], [2.18, 0.3]]
  g.add(body(top, W, 0.22, [{ x: wb, r: 0.41, y: r }, { x: -wb, r: 0.41, y: r }], M.paint(0xa3121c), 0.1))
  const glass = tinted()
  g.add(pane([0.15, 1.27], [0.85, 0.95], 1.42, glass), pane([-1.62, 0.96], [-1.05, 1.19], 1.3, glass))
  g.add(...sideGlass([[-1.0, 1.0], [-0.86, 1.15], [-0.32, 1.22], [0.12, 1.2], [0.72, 0.98]], W / 2, glass))
  const head = glow(0xffffff, 0.15)
  for (const z of [-0.62, 0.62]) {
    const h = boxM(0.36, 0.05, 0.4, head, 1.98, 0.68, z)
    h.rotation.z = -0.32
    g.add(h)
    g.add(boxM(0.04, 0.05, 0.42, glow(0xff2020, 0.7), -2.21, 0.84, z * 1.05)) // taillights
    g.add(boxM(0.28, 0.06, 0.12, M.matte(0x101010, 0.5), 0.78, 1.0, z * 1.62)) // mirrors
    g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 16).rotateZ(PI / 2), M.metal(0x9a9da2, 0.3), -2.24, 0.3, z * 0.55)) // exhausts
  }
  g.add(boxM(0.05, 0.05, 1.5, glow(0xff2020, 0.7), -2.21, 0.86, 0))
  g.add(boxM(0.06, 0.24, 1.15, M.matte(0x0c0c0d, 0.6), 2.17, 0.38, 0)) // grille
  g.add(boxM(0.5, 0.03, 1.6, M.matte(0x0c0c0d, 0.5), 2.0, 0.2, 0)) // splitter
  wheels(g, [[wb, 0.8], [wb, -0.8], [-wb, 0.8], [-wb, -0.8]], r, 0.26, 5)
  const ease = easer()
  let lit = 0.15
  return {
    object: g,
    update: (t, active) => {
      const greet = Math.pow(Math.max(0, Math.sin(t * 0.9)), 24) * 1.6 // a short flash every few seconds
      lit = ease(lit, active ? 2.4 : 0.15 + greet, t, 4)
      head.emissiveIntensity = lit
    },
  }
}

// ——— DeLorean DMC-12: brushed stainless wedge, gull-wing doors that rise when you come close, time-travel arcs. ———
export function delorean(): Model {
  const g = new THREE.Group()
  const W = 1.86
  const wb = 1.2
  const steel = M.brushed(0xc4c8cc)
  const top: P[] = [[-2.1, 0.3], [-2.13, 0.76], [-1.98, 0.86], [-0.78, 1.1], [0.12, 1.13], [0.82, 0.86], [1.6, 0.72], [2.08, 0.62], [2.12, 0.34]]
  g.add(body(top, W, 0.22, [{ x: wb, r: 0.39, y: 0.33 }, { x: -wb, r: 0.4, y: 0.33 }], steel, 0.06))
  const glass = tinted()
  const black = M.matte(0x111111, 0.6)
  g.add(pane([0.12, 1.13], [0.82, 0.86], 1.46, glass), pane([-1.98, 0.86], [-0.78, 1.1], 1.3, glass))
  for (let i = 0; i < 9; i++) {
    const k = (i + 0.5) / 9
    g.add(boxM(0.05, 0.03, 1.42, black, -1.98 + 1.2 * k, 0.88 + 0.24 * k + 0.03, 0)) // rear louvres
  }
  for (const s of [1, -1]) {
    g.add(boxM(3.3, 0.1, 0.01, black, 0.05, 0.47, s * (W / 2 + 0.006))) // rubbing strip
    g.add(boxM(0.02, 0.16, 0.55, glow(0xff2a1a, 0.7), -2.14, 0.62, s * 0.58)) // tail grille
    g.add(boxM(0.03, 0.09, 0.32, glow(0xffffff, 0.3), 2.1, 0.55, s * 0.55))
    // Dark opening revealed when the door lifts.
    g.add(mesh(new THREE.PlaneGeometry(1.15, 0.55), new THREE.MeshStandardMaterial({ color: 0x050505, side: THREE.DoubleSide }), -0.15, 0.82, s * (W / 2 + 0.003)))
  }
  // Gull-wing doors hinged on the roof centre line.
  const doors = [1, -1].map((s) => {
    const pivot = new THREE.Group()
    pivot.position.set(-0.15, 1.13, s * 0.3)
    pivot.add(boxM(1.2, 0.03, 0.66, steel, 0, 0.012, s * 0.33))
    pivot.add(boxM(1.2, 0.68, 0.04, steel, 0, -0.34, s * 0.65))
    pivot.add(boxM(0.86, 0.26, 0.01, glass, 0.08, -0.16, s * 0.675))
    g.add(pivot)
    return { pivot, s }
  })
  wheels(g, [[wb, 0.8], [wb, -0.8], [-wb, 0.8], [-wb, -0.8]], 0.33, 0.24, 10)
  // Time-travel effects: blue arcs around the car and two fire trails, only while the visitor is close.
  const arcMat = additive(0x7fd8ff, 0)
  const arcs = [0.45, 0.85, 1.2].map((y, i) => {
    const a = mesh(new THREE.TorusGeometry(2.4 - i * 0.2, 0.03, 6, 80, PI * 1.3), arcMat, 0, y, 0)
    a.rotation.x = PI / 2
    g.add(a)
    return a
  })
  const fireMat = additive(0xff7a20, 0)
  for (const s of [1, -1]) g.add(mesh(new THREE.PlaneGeometry(1.6, 0.12).rotateX(-PI / 2), fireMat, -2.95, 0.02, s * 0.8))
  const ease = easer()
  let open = 0
  return {
    object: g,
    update: (t, active) => {
      open = ease(open, active ? 1 : 0, t, 1.6)
      for (const d of doors) d.pivot.rotation.x = -d.s * open * 1.2
      arcMat.opacity = open * (0.35 + 0.35 * (0.5 + 0.5 * Math.sin(t * 47.3) * Math.cos(t * 29.1)))
      arcs.forEach((a, i) => {
        a.rotation.z = t * (2 + i) * (i % 2 ? -1 : 1)
      })
      fireMat.opacity = open * (0.5 + 0.3 * Math.sin(t * 23))
    },
  }
}

const rod = (a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material) => {
  const me = mesh(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 8), m)
  me.position.copy(a).add(b).multiplyScalar(0.5)
  me.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize())
  return me
}

// ——— Formula 1, 2011 season: shark-fin engine cover, DRS rear flap, exposed Pirelli tyres, rain light. ———
export function f1(): Model {
  const g = new THREE.Group()
  const chassis = new THREE.Group() // sprung mass: bobs on its suspension
  g.add(chassis)
  const navy = M.paint(0x14204a)
  const red = M.paint(0xc8202a)
  const carbon = M.matte(0x16171a, 0.35)
  chassis.add(body([[-2.15, 0.2], [-2.1, 0.55], [-1.6, 0.62], [-0.9, 0.8], [-0.58, 0.99], [-0.36, 1.0], [-0.2, 0.78], [0.35, 0.72], [1.2, 0.5], [2.25, 0.28], [2.42, 0.2]], 0.56, 0.1, [], navy, 0.1))
  chassis.add(body([[-1.45, 0.12], [-1.3, 0.38], [-0.3, 0.58], [0.3, 0.58], [0.48, 0.44], [0.48, 0.12]], 1.3, 0.12, [], navy, 0.12)) // sidepods
  const fin = new THREE.ExtrudeGeometry(new THREE.Shape([[-1.95, 0.6], [-0.95, 0.82], [-0.58, 0.98], [-0.58, 0.8], [-1.95, 0.56]].map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.02, bevelEnabled: false })
  chassis.add(mesh(fin.translate(0, 0, -0.01), navy)) // shark fin
  chassis.add(boxM(1.6, 0.025, 0.58, red, 0.6, 0.67, 0)) // livery stripe
  chassis.add(boxM(0.25, 0.08, 0.6, M.paint(0xf2c500), 2.25, 0.27, 0)) // nose tip
  chassis.add(boxM(0.5, 0.05, 0.4, M.matte(0x050505, 0.8), 0.08, 0.745, 0)) // cockpit opening
  chassis.add(mesh(new THREE.SphereGeometry(0.14, 24, 16), M.paint(0xf2c500), 0.02, 0.86, 0)) // helmet
  chassis.add(mesh(new THREE.SphereGeometry(0.141, 24, 8, -PI / 2.6, PI / 1.3, PI * 0.36, PI * 0.16), tinted(), 0.02, 0.86, 0)) // visor
  // Front wing.
  chassis.add(boxM(0.48, 0.025, 1.75, carbon, 2.32, 0.11, 0))
  const flap = boxM(0.28, 0.02, 1.6, red, 2.18, 0.17, 0)
  flap.rotation.z = 0.28
  chassis.add(flap)
  for (const s of [1, -1]) chassis.add(boxM(0.55, 0.22, 0.02, carbon, 2.3, 0.17, s * 0.875))
  // Rear wing with its DRS flap (introduced in 2011).
  for (const s of [1, -1]) chassis.add(boxM(0.62, 0.78, 0.02, carbon, -2.05, 0.74, s * 0.5))
  chassis.add(boxM(0.32, 0.03, 1.0, navy, -2.02, 0.95, 0), boxM(0.26, 0.03, 1.0, carbon, -2.05, 0.45, 0))
  const drs = new THREE.Group()
  drs.position.set(-2.18, 1.03, 0)
  drs.add(boxM(0.24, 0.022, 1.0, red, 0.11, 0, 0))
  chassis.add(drs)
  const rain = glow(0xff1a1a, 0.4)
  chassis.add(boxM(0.03, 0.06, 0.12, rain, -2.17, 0.25, 0))
  for (const s of [1, -1]) chassis.add(boxM(0.12, 0.05, 0.1, carbon, 0.55, 0.78, s * 0.42)) // mirrors
  // Wheels (unsprung) and wishbones.
  const fr = 0.33
  const ws = [...wheels(g, [[1.7, 0.78], [1.7, -0.78]], fr, 0.27, 7), ...wheels(g, [[-1.55, 0.72], [-1.55, -0.72]], fr, 0.37, 7)]
  const arm = M.matte(0x111216, 0.4)
  for (const [x, z] of [[1.7, 0.78], [1.7, -0.78], [-1.55, 0.72], [-1.55, -0.72]] as const) {
    const s = Math.sign(z)
    for (const dy of [-0.06, 0.1]) chassis.add(rod(new THREE.Vector3(x - 0.25, 0.33 + dy, s * 0.25), new THREE.Vector3(x, 0.33 + dy * 0.8, z - s * 0.14), 0.016, arm))
  }
  return {
    object: g,
    update: (t, active) => {
      const speed = active ? 9 : 2.5
      ws.forEach((w) => {
        w.rotation.z = -t * speed
      })
      chassis.position.y = 0.012 * Math.sin(t * 3.1) + 0.006 * Math.sin(t * 7.3)
      chassis.rotation.z = 0.004 * Math.sin(t * 2.3)
      drs.rotation.z = (active || Math.sin(t * 0.8) > 0.4 ? 1 : 0) * 0.75 // flap opens as on a straight
      rain.emissiveIntensity = Math.sin(t * 8) > 0 ? 1.2 : 0.2
    },
  }
}

// ——— Amphibious car (Amphicar 770 spirit): boat bow, twin propellers, navigation lights; it rides the swell. ———
export function amphibious(): Model {
  const g = new THREE.Group()
  const hull = new THREE.Group() // rocks on the water; wheels stay with it
  g.add(hull)
  const W = 1.57
  const top: P[] = [[-2.15, 0.32], [-2.2, 0.62], [-2.05, 0.92], [-1.2, 0.95], [-0.2, 0.92], [0.95, 0.92], [1.75, 0.9], [2.1, 0.8], [2.32, 0.55], [2.05, 0.3]]
  hull.add(body(top, W, 0.28, [{ x: 1.05, r: 0.37, y: 0.3 }, { x: -1.05, r: 0.37, y: 0.3 }], M.paint(0x3f9fc4), 0.12))
  hull.add(boxM(3.9, 0.06, 0.02, M.paint(0xf4f1ea), 0.05, 0.72, W / 2 + 0.01), boxM(3.9, 0.06, 0.02, M.paint(0xf4f1ea), 0.05, 0.72, -W / 2 - 0.01))
  hull.add(pane([0.55, 1.32], [0.8, 0.93], 1.4, M.glass()))
  const seat = M.matte(0x7a1f1f, 0.7)
  hull.add(boxM(0.5, 0.35, 1.25, seat, 0.05, 1.08, 0), boxM(0.5, 0.35, 1.25, seat, -0.85, 1.08, 0))
  hull.add(mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.4, 20).rotateX(PI / 2), M.matte(0xf1ece0, 0.8), -1.75, 1.05, 0)) // folded soft top
  const chrome = M.metal(0xd8dbe0, 0.2)
  hull.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.5, 12).rotateX(PI / 2), chrome, 2.25, 0.42, 0), mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.5, 12).rotateX(PI / 2), chrome, -2.2, 0.42, 0))
  for (const s of [1, -1]) {
    hull.add(mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 20).rotateZ(PI / 2), glow(0xfff2d0, 0.4), 2.12, 0.76, s * 0.5))
    hull.add(mesh(new THREE.SphereGeometry(0.035, 12, 8), glow(s > 0 ? 0x30ff60 : 0xff2a2a, 1.4), 1.9, 0.95, s * 0.72)) // starboard green, port red
  }
  const props = [0.38, -0.38].map((z) => {
    const p = new THREE.Group()
    p.position.set(-2.25, 0.36, z)
    for (let i = 0; i < 3; i++) {
      const b = boxM(0.02, 0.2, 0.07, M.metal(0xc9a14a, 0.3), 0, 0.08, 0)
      const hub = new THREE.Group().add(b)
      hub.rotation.x = (i * 2 * PI) / 3
      p.add(hub)
    }
    hull.add(p)
    return p
  })
  wheels(hull, [[1.05, 0.68], [1.05, -0.68], [-1.05, 0.68], [-1.05, -0.68]], 0.3, 0.2, 6)
  return {
    object: g,
    update: (t, active) => {
      hull.position.y = 0.035 * Math.sin(t * 1.3)
      hull.rotation.x = 0.025 * Math.sin(t * 0.9)
      hull.rotation.z = 0.02 * Math.sin(t * 1.1 + 1)
      props.forEach((p) => {
        p.rotation.x = t * (active ? 18 : 6)
      })
    },
  }
}

// ——— Flying car: pearl teardrop body, glass canopy, four ducted fans with pulsing thrust. ———
export function flyingCar(): Model {
  const g = new THREE.Group()
  const pearl = M.paint(0xe9edf2)
  g.add(body([[-2.0, 0.42], [-2.12, 0.62], [-1.6, 0.8], [-0.6, 0.95], [0.6, 0.95], [1.6, 0.74], [2.18, 0.52], [2.0, 0.36], [-1.9, 0.33]], 1.7, 0.33, [], pearl, 0.14))
  g.add(mesh(new THREE.SphereGeometry(1, 40, 20, 0, 2 * PI, 0, PI / 2).scale(1.55, 0.48, 0.72), tinted(), 0.05, 0.92, 0)) // canopy
  g.add(boxM(3.6, 0.03, 0.02, glow(0x5fe0ff, 1.2), 0, 0.6, 0.86), boxM(3.6, 0.03, 0.02, glow(0x5fe0ff, 1.2), 0, 0.6, -0.86)) // light line
  const duct = M.paint(0x2a2d33)
  const fans: THREE.Group[] = []
  const thrust: THREE.MeshBasicMaterial[] = []
  for (const [x, z] of [[1.55, 1.3], [1.55, -1.3], [-1.55, 1.3], [-1.55, -1.3]] as const) {
    g.add(boxM(0.25, 0.08, 0.6, duct, x, 0.6, z * 0.72)) // arm
    g.add(mesh(new THREE.TorusGeometry(0.48, 0.07, 12, 40).rotateX(PI / 2), duct, x, 0.6, z))
    const fan = new THREE.Group()
    fan.position.set(x, 0.6, z)
    for (let i = 0; i < 4; i++) {
      const b = boxM(0.84, 0.015, 0.1, M.metal(0xb0b6be, 0.3))
      b.rotation.set(0.25, (i * PI) / 4, 0)
      fan.add(b)
    }
    fan.add(mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.1, 16), duct))
    g.add(fan)
    fans.push(fan)
    const tm = additive(0x5fd8ff, 0.25)
    thrust.push(tm)
    g.add(mesh(new THREE.ConeGeometry(0.42, 0.9, 24, 1, true).rotateX(PI), tm, x, 0.1, z))
  }
  return {
    object: g,
    update: (t, active) => {
      fans.forEach((f, i) => {
        f.rotation.y = t * (active ? 30 : 18) * (i % 2 ? -1 : 1)
      })
      thrust.forEach((m, i) => {
        m.opacity = (active ? 0.4 : 0.22) + 0.08 * Math.sin(t * 17 + i * 1.7)
      })
      g.rotation.z = 0.025 * Math.sin(t * 0.7) // gentle pitch in the air
      g.rotation.x = 0.02 * Math.sin(t * 0.5 + 2)
    },
  }
}

// ——— Inflatable car: glossy yellow PVC, rubber-ring tyres, a foot pump. It bounces and keeps re-inflating. ———
export function inflatableCar(): Model {
  const g = new THREE.Group()
  const car = new THREE.Group()
  g.add(car)
  const pvc = M.pvc(0xffd21f)
  car.add(mesh(new THREE.CapsuleGeometry(0.72, 2.4, 10, 28).rotateZ(PI / 2).scale(1, 0.85, 1.15), pvc, 0, 0.95, 0))
  car.add(mesh(new THREE.SphereGeometry(0.75, 32, 20).scale(1.35, 0.8, 1.05), pvc, -0.3, 1.55, 0))
  car.add(mesh(new THREE.SphereGeometry(0.62, 32, 20).scale(1.3, 0.72, 1.12), M.pvc(0x7fd3ff), -0.05, 1.56, 0)) // window bubble
  for (const x of [-1.2, 0, 1.2]) car.add(mesh(new THREE.TorusGeometry(0.82, 0.015, 8, 48).rotateY(PI / 2).scale(1, 0.8, 1.04), M.pvc(0xfff3c4), x, 0.95, 0)) // weld seams
  for (const [x, z] of [[1.2, 0.82], [1.2, -0.82], [-1.2, 0.82], [-1.2, -0.82]] as const) car.add(mesh(new THREE.TorusGeometry(0.3, 0.15, 14, 32), M.pvc(0x1c1c1c), x, 0.42, z))
  car.add(mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.12, 12), M.pvc(0xe0312b), -1.6, 1.62, 0)) // valve
  for (const s of [1, -1]) car.add(mesh(new THREE.SphereGeometry(0.12, 16, 12).scale(0.4, 1, 1), M.pvc(0xffffff), 1.83, 1.0, s * 0.45)) // headlights
  // Foot pump beside the car, hose to the valve.
  const pump = new THREE.Group()
  pump.position.set(-2.4, 0, 1.0)
  pump.add(boxM(0.36, 0.1, 0.24, M.pvc(0x2b6fd6), 0, 0.05, 0), boxM(0.3, 0.06, 0.2, M.pvc(0x1c1c1c), 0.02, 0.14, 0))
  g.add(pump)
  const hose = new THREE.CatmullRomCurve3([new THREE.Vector3(-2.4, 0.1, 1.0), new THREE.Vector3(-2.2, 0.05, 0.4), new THREE.Vector3(-1.9, 0.9, 0.1), new THREE.Vector3(-1.62, 1.6, 0)])
  g.add(mesh(new THREE.TubeGeometry(hose, 40, 0.025, 8), M.pvc(0x1c1c1c)))
  return {
    object: g,
    update: (t, active) => {
      const k = active ? 1.8 : 1
      const ph = t * 1.6 * k
      const bounce = Math.abs(Math.sin(ph))
      const cycle = t % 7 // re-inflates every 7 s
      const inflate = 1 - 0.07 * Math.exp(-cycle * 1.4) * Math.cos(cycle * 9)
      car.position.y = bounce * 0.12 * k
      const squash = 1 - 0.06 * (1 - bounce) * k // flattens on contact
      car.scale.set(inflate / Math.sqrt(squash), inflate * squash, inflate / Math.sqrt(squash))
    },
  }
}
