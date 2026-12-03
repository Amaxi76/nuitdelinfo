import * as THREE from 'three'
import { column, marble } from './architecture'

export type ModelKind =
  | 'vintageCar' | 'woodWheel' | 'engine' | 'gearbox' | 'electricCar' | 'battery'
  | 'ammonite' | 'crystal' | 'meteorite'
  | 'amphora' | 'column' | 'coin'

// update(t) animates the model's own parts; the room adds the spin and float.
export interface Model {
  object: THREE.Object3D
  update?: (t: number) => void
}

const mat = (color: number, o: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.3, ...o })

function mesh(geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) {
  const me = new THREE.Mesh(geo, m)
  me.position.set(x, y, z)
  return me
}

// Wheel in the XY plane (axle along Z).
function wheel(r: number, tube: number, spokes: number, rimColor: number) {
  const w = new THREE.Group()
  const rim = mat(rimColor)
  w.add(mesh(new THREE.TorusGeometry(r, tube, 12, 32), mat(0x111111, { roughness: 0.9, metalness: 0 })))
  w.add(mesh(new THREE.CylinderGeometry(r * 0.2, r * 0.2, tube * 2.2, 16).rotateX(Math.PI / 2), rim))
  for (let i = 0; i < spokes; i++) {
    const s = mesh(new THREE.BoxGeometry(tube * 0.5, r * 2 - tube, tube * 0.5), rim)
    s.rotation.z = (i * Math.PI) / spokes
    w.add(s)
  }
  return w
}

function car(vintage: boolean): Model {
  const g = new THREE.Group()
  const wheels: THREE.Group[] = []
  if (vintage) {
    const body = mat(0x1a1a1a, { metalness: 0.6, roughness: 0.3 })
    g.add(mesh(new THREE.BoxGeometry(1.2, 0.12, 0.5), body, 0, 0.3, 0))
    g.add(mesh(new THREE.BoxGeometry(0.4, 0.24, 0.4), body, 0.38, 0.48, 0))
    g.add(mesh(new THREE.BoxGeometry(0.45, 0.4, 0.48), body, -0.15, 0.56, 0))
    g.add(mesh(new THREE.BoxGeometry(0.55, 0.04, 0.54), body, -0.15, 0.9, 0))
    g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 16).rotateZ(Math.PI / 2), mat(0xfff2b0, { emissive: 0xffd060, emissiveIntensity: 0.6 }), 0.6, 0.5, 0.15))
    g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 16).rotateZ(Math.PI / 2), mat(0xfff2b0, { emissive: 0xffd060, emissiveIntensity: 0.6 }), 0.6, 0.5, -0.15))
    for (const [x, z] of [[0.42, 0.28], [0.42, -0.28], [-0.42, 0.28], [-0.42, -0.28]] as const) {
      const w = wheel(0.19, 0.03, 6, 0xa0522d)
      w.position.set(x, 0.19, z)
      wheels.push(w)
      g.add(w)
    }
  } else {
    const body = mat(0x2a7de1, { metalness: 0.8, roughness: 0.2 })
    g.add(mesh(new THREE.BoxGeometry(1.3, 0.22, 0.56), body, 0, 0.25, 0))
    g.add(mesh(new THREE.BoxGeometry(0.66, 0.18, 0.5), mat(0x0b1a2a, { metalness: 0.9, roughness: 0.05 }), -0.05, 0.45, 0))
    g.add(mesh(new THREE.BoxGeometry(0.02, 0.03, 0.5), mat(0x66ffff, { emissive: 0x33ffff, emissiveIntensity: 1.5 }), 0.66, 0.3, 0))
    g.add(mesh(new THREE.BoxGeometry(0.02, 0.03, 0.5), mat(0xff3333, { emissive: 0xff0000, emissiveIntensity: 1.2 }), -0.66, 0.3, 0))
    for (const [x, z] of [[0.42, 0.29], [0.42, -0.29], [-0.42, 0.29], [-0.42, -0.29]] as const) {
      const w = wheel(0.14, 0.04, 3, 0xcccccc)
      w.position.set(x, 0.15, z)
      wheels.push(w)
      g.add(w)
    }
  }
  return { object: g, update: (t) => wheels.forEach((w) => (w.rotation.z = -t * 3)) }
}

function woodWheel(): Model {
  const w = wheel(0.45, 0.05, 6, 0xa0522d)
  w.position.y = 0.5
  const g = new THREE.Group().add(w)
  return { object: g, update: (t) => (w.rotation.z = -t) }
}

function engine(): Model {
  const g = new THREE.Group()
  const metal = mat(0x8a8f98, { metalness: 0.8, roughness: 0.35 })
  g.add(mesh(new THREE.BoxGeometry(0.9, 0.45, 0.4), metal, 0, 0.3, 0))
  const pistons = [-0.3, -0.1, 0.1, 0.3].map((x) => {
    const p = mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.2, 20), mat(0xd0d4da, { metalness: 0.9, roughness: 0.2 }), x, 0.65, 0)
    g.add(p)
    return p
  })
  const pulley = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 24).rotateZ(Math.PI / 2), mat(0x333333), 0.48, 0.25, 0)
  pulley.add(mesh(new THREE.BoxGeometry(0.07, 0.2, 0.03), mat(0xcc3333), 0, 0, 0))
  g.add(pulley)
  const phases = [0, Math.PI, Math.PI, 0] // inline-4: pistons 1&4 vs 2&3
  return {
    object: g,
    update: (t) => {
      pistons.forEach((p, i) => (p.position.y = 0.65 + 0.07 * Math.sin(t * 6 + phases[i]!)))
      pulley.rotation.x = t * 6
    },
  }
}

function gear(r: number, teeth: number, color: number) {
  const g = new THREE.Group()
  const m = mat(color, { metalness: 0.85, roughness: 0.3 })
  g.add(mesh(new THREE.CylinderGeometry(r, r, 0.1, 32).rotateX(Math.PI / 2), m))
  g.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.14, 12).rotateX(Math.PI / 2), mat(0x222222)))
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2
    const tooth = mesh(new THREE.BoxGeometry(0.07, 0.08, 0.1), m, Math.cos(a) * (r + 0.035), Math.sin(a) * (r + 0.035), 0)
    tooth.rotation.z = a
    g.add(tooth)
  }
  return g
}

function gearbox(): Model {
  const g = new THREE.Group()
  g.add(mesh(new THREE.BoxGeometry(1.1, 0.06, 0.3), mat(0x333333), 0, 0.03, 0))
  const big = gear(0.33, 16, 0xc9a227)
  const small = gear(0.2, 10, 0xb0b8c0)
  big.position.set(-0.24, 0.45, 0)
  small.position.set(0.34, 0.45, 0)
  g.add(big, small)
  return {
    object: g,
    update: (t) => {
      big.rotation.z = t
      small.rotation.z = -t * 1.6 + Math.PI / 10 // 16/10 ratio, offset half a tooth to mesh
    },
  }
}

function battery(): Model {
  const g = new THREE.Group()
  g.add(mesh(new THREE.BoxGeometry(0.9, 0.32, 0.6), mat(0x88ccff, { transparent: true, opacity: 0.2, metalness: 0.1 }), 0, 0.2, 0))
  const columns: THREE.MeshStandardMaterial[] = []
  for (let c = 0; c < 6; c++) {
    const m = mat(0x2ecc71, { emissive: 0x2ecc71, emissiveIntensity: 0.3 })
    columns.push(m)
    for (let r = 0; r < 4; r++) g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.26, 16), m, -0.35 + c * 0.14, 0.2, -0.21 + r * 0.14))
  }
  g.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.08, 12), mat(0xcc2222), -0.3, 0.4, 0))
  g.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.08, 12), mat(0x111111), 0.3, 0.4, 0))
  // A charge wave sweeps across the columns.
  return { object: g, update: (t) => columns.forEach((m, i) => (m.emissiveIntensity = 0.2 + 0.8 * Math.max(0, Math.sin(t * 3 - i * 0.6)))) }
}

function ammonite(): Model {
  const g = new THREE.Group()
  const shell = mat(0xb08d57, { roughness: 0.7, metalness: 0.1 })
  // Logarithmic spiral of shrinking chambers, in the XY plane.
  for (let a = 0; a < Math.PI * 4; a += 0.28) {
    const r = 0.04 * Math.exp(0.18 * a)
    g.add(mesh(new THREE.SphereGeometry(r * 0.42, 12, 10), shell, Math.cos(a) * r, 0.5 + Math.sin(a) * r, 0))
  }
  return { object: g }
}

function crystal(): Model {
  const g = new THREE.Group()
  g.add(mesh(new THREE.DodecahedronGeometry(0.32), mat(0x6b6560, { flatShading: true, roughness: 0.9 }), 0, 0.15, 0))
  const amethyst = mat(0x9b59d0, { transparent: true, opacity: 0.85, roughness: 0.1, metalness: 0.1, emissive: 0x6a1fa0, flatShading: true })
  for (let i = 0; i < 7; i++) {
    const c = mesh(new THREE.OctahedronGeometry(0.12).scale(1, 2.6, 1), amethyst, Math.cos(i * 2.4) * 0.15, 0.45, Math.sin(i * 2.4) * 0.15)
    c.rotation.set(Math.cos(i * 1.7) * 0.5, 0, Math.sin(i * 1.3) * 0.5)
    g.add(c)
  }
  return { object: g, update: (t) => (amethyst.emissiveIntensity = 0.3 + 0.25 * Math.sin(t * 2)) }
}

function meteorite(): Model {
  const geo = new THREE.DodecahedronGeometry(0.38, 1)
  const p = geo.attributes.position!
  for (let i = 0; i < p.count; i++) {
    const k = 1 + 0.12 * Math.sin(p.getX(i) * 13) * Math.cos(p.getY(i) * 11 + p.getZ(i) * 7) // deterministic bumps
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k)
  }
  geo.computeVertexNormals()
  const g = new THREE.Group().add(mesh(geo, mat(0x4a423b, { metalness: 0.85, roughness: 0.45, flatShading: true }), 0, 0.45, 0))
  return { object: g }
}

function amphora(): Model {
  // Half-profile (radius, height) revolved around Y.
  const profile = [[0, 0], [0.12, 0], [0.1, 0.06], [0.28, 0.35], [0.3, 0.55], [0.22, 0.78], [0.1, 0.9], [0.09, 1.05], [0.13, 1.1]].map(
    ([x, y]) => new THREE.Vector2(x, y),
  )
  const clay = mat(0xc0652c, { roughness: 0.75, metalness: 0, side: THREE.DoubleSide })
  const g = new THREE.Group().add(mesh(new THREE.LatheGeometry(profile, 32), clay))
  g.add(mesh(new THREE.CylinderGeometry(0.302, 0.29, 0.14, 32, 1, true), mat(0x1a1a1a, { roughness: 0.6, side: THREE.DoubleSide }), 0, 0.5, 0))
  for (const s of [-1, 1]) {
    const h = mesh(new THREE.TorusGeometry(0.14, 0.025, 8, 16, Math.PI), clay, s * 0.17, 0.92, 0)
    h.rotation.z = s * -Math.PI / 2
    g.add(h)
  }
  return { object: g }
}

function columnModel(): Model {
  return { object: column(1.2, 0.2, marble()) }
}

function coin(): Model {
  const silver = mat(0xd8d8d8, { metalness: 0.5, roughness: 0.3 }) // full metalness renders black without an env map
  const g = new THREE.Group()
  g.add(mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 48).rotateX(Math.PI / 2), silver, 0, 0.5, 0))
  g.add(mesh(new THREE.TorusGeometry(0.34, 0.025, 8, 48), silver, 0, 0.5, 0.03))
  // Athena's owl in relief: body, head, two big eyes.
  g.add(mesh(new THREE.SphereGeometry(0.13, 16, 12).scale(1, 1.3, 0.35), silver, 0, 0.44, 0.03))
  g.add(mesh(new THREE.SphereGeometry(0.09, 16, 12).scale(1, 1, 0.4), silver, 0, 0.63, 0.03))
  for (const x of [-0.04, 0.04]) g.add(mesh(new THREE.SphereGeometry(0.03, 10, 8), mat(0x333333), x, 0.64, 0.07))
  return { object: g }
}

export const buildModel: Record<ModelKind, () => Model> = {
  vintageCar: () => car(true),
  electricCar: () => car(false),
  woodWheel,
  engine,
  gearbox,
  battery,
  ammonite,
  crystal,
  meteorite,
  amphora,
  column: columnModel,
  coin,
}
