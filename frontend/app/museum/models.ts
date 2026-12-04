import * as THREE from 'three'
import { M, drawnTex } from './materials'
import { amphibious, delorean, f1, flyingCar, inflatableCar, supra } from './vehicles'
import { framedPortrait, sportComputerDesk } from './sportProps'

export type ModelKind =
  | 'woodWheel' | 'engine' | 'gearbox' | 'battery'
  | 'discus' | 'halteres' | 'football'
  | 'portraitMbappe' | 'portraitMarchand' | 'sportComputer'
  | 'smartphone' | 'chip' | 'drone'
  | 'cookie' | 'macarons' | 'chocolateBar' | 'labCookie'
  | 'roulette' | 'dice' | 'chips'
  | 'toilet' | 'paperRoll' | 'faucet' | 'shellToilet'
  | 'cursor' | 'modem' | 'emoji'
  | 'supra' | 'delorean' | 'f1' | 'amphibious' | 'flyingCar' | 'inflatableCar'

// update(t, active) animates the model's own parts (active = hovered or selected); the room adds spin and float.
export interface Model {
  object: THREE.Object3D
  update?: (t: number, active: boolean) => void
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

function woodWheel(): Model {
  const w = wheel(0.45, 0.05, 6, 0xa0522d)
  w.position.y = 0.5
  const g = new THREE.Group().add(w)
  return {
    object: g,
    update: (t) => {
      w.rotation.z = -t
    },
  }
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
      pistons.forEach((p, i) => {
        p.position.y = 0.65 + 0.07 * Math.sin(t * 6 + phases[i]!)
      })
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
  return {
    object: g,
    update: (t) => {
      columns.forEach((m, i) => {
        m.emissiveIntensity = 0.2 + 0.8 * Math.max(0, Math.sin(t * 3 - i * 0.6))
      })
    },
  }
}

const lathe = (pts: [number, number][], m: THREE.Material, seg = 48) =>
  new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg), m)

// ——— Sport ———
function discus(): Model {
  const d = lathe([[0, -0.03], [0.1, -0.035], [0.3, -0.012], [0.33, 0], [0.3, 0.012], [0.1, 0.035], [0, 0.03]], M.metal(0xa8743a, 0.3))
  d.rotation.x = Math.PI / 2
  d.position.y = 0.5
  return { object: new THREE.Group().add(d) }
}

function halteres(): Model {
  const g = new THREE.Group()
  const stone = M.stone(0x9b9183)
  for (const x of [-0.22, 0.22]) {
    // Carved stone weight with a hand grip cut in the middle.
    const h = lathe([[0, -0.16], [0.11, -0.15], [0.13, -0.08], [0.06, -0.02], [0.06, 0.02], [0.12, 0.08], [0.1, 0.16], [0, 0.17]], stone, 32)
    h.rotation.z = Math.PI / 2
    h.position.set(x, 0.3 + (x > 0 ? 0.04 : 0), 0)
    g.add(h)
  }
  return { object: g }
}

function football(): Model {
  const g = new THREE.Group()
  const r = 0.3
  g.add(mesh(new THREE.SphereGeometry(r, 64, 32), M.matte(0xf4f4f0, 0.45), 0, 0.5, 0))
  // 12 black pentagons sit on the vertices of an icosahedron.
  const ico = new THREE.IcosahedronGeometry(1, 0)
  const p = ico.attributes.position!
  const seen = new Set<string>()
  const patch = M.matte(0x111111, 0.4)
  for (let i = 0; i < p.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(p, i).normalize()
    const k = v.toArray().map((n) => n.toFixed(2)).join()
    if (seen.has(k)) continue
    seen.add(k)
    const cap = new THREE.Mesh(new THREE.SphereGeometry(r * 1.004, 5, 1, 0, Math.PI * 2, 0, 0.36), patch)
    cap.position.set(0, 0.5, 0)
    cap.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v)
    g.add(cap)
  }
  return { object: g }
}

// ——— Technologies ———
function smartphone(): Model {
  const g = new THREE.Group()
  const shape = new THREE.Shape()
  const w = 0.36, h = 0.74, r = 0.06
  shape.moveTo(-w / 2 + r, -h / 2).lineTo(w / 2 - r, -h / 2).quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r).lineTo(w / 2, h / 2 - r)
    .quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2).lineTo(-w / 2 + r, h / 2).quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r)
    .lineTo(-w / 2, -h / 2 + r).quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2)
  const body = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.03, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 4 }), M.metal(0x2b2d31, 0.25))
  body.position.set(0, 0.55, -0.015)
  g.add(body)
  const screenTex = drawnTex('phoneScreen', 512, (c, s) => {
    const grd = c.createLinearGradient(0, 0, s, s)
    grd.addColorStop(0, '#1b2a6b')
    grd.addColorStop(1, '#7a2b8f')
    c.fillStyle = grd
    c.fillRect(0, 0, s, s)
    for (let i = 0; i < 16; i++) {
      c.fillStyle = `hsl(${i * 37}, 70%, 60%)`
      c.beginPath()
      c.roundRect(60 + (i % 4) * 110, 90 + Math.floor(i / 4) * 110, 70, 70, 18)
      c.fill()
    }
  })
  const screen = mesh(new THREE.PlaneGeometry(w - 0.03, h - 0.04), new THREE.MeshStandardMaterial({ map: screenTex, emissive: 0xffffff, emissiveMap: screenTex, emissiveIntensity: 0.9, roughness: 0.05 }), 0, 0.55, 0.023)
  g.add(screen)
  return { object: g }
}

function chip(): Model {
  const g = new THREE.Group()
  const pcb = drawnTex('pcb', 512, (c, s) => {
    c.fillStyle = '#0f4d2c'
    c.fillRect(0, 0, s, s)
    c.strokeStyle = '#c9a24a'
    c.lineWidth = 3
    for (let i = 0; i < 40; i++) {
      const y = (i * 61) % s
      c.beginPath()
      c.moveTo(0, y)
      c.lineTo(s * 0.3 + ((i * 37) % 120), y)
      c.lineTo(s * 0.3 + ((i * 37) % 120) + 40, y + 40)
      c.stroke()
    }
  })
  g.add(mesh(new THREE.BoxGeometry(0.8, 0.03, 0.8), new THREE.MeshStandardMaterial({ map: pcb, roughness: 0.5 }), 0, 0.3, 0))
  g.add(mesh(new THREE.BoxGeometry(0.42, 0.05, 0.42), M.metal(0xb9bcc2, 0.3), 0, 0.34, 0)) // heat spreader
  const gold = M.metal(0xd4a640, 0.25)
  for (let i = 0; i < 12; i++) {
    for (const [x, z, rot] of [[-0.25, 0, 0], [0.25, 0, 0], [0, -0.25, 1], [0, 0.25, 1]] as const) {
      const o = -0.18 + i * 0.033
      const pin = mesh(new THREE.BoxGeometry(0.06, 0.008, 0.012), gold, x + (rot ? o : 0), 0.32, z + (rot ? 0 : o))
      if (rot) pin.rotation.y = Math.PI / 2
      g.add(pin)
    }
  }
  g.rotation.x = 0.5
  return { object: g }
}

function drone(): Model {
  const g = new THREE.Group()
  const shell = M.matte(0xe8e8ea, 0.3)
  g.add(mesh(new THREE.SphereGeometry(0.14, 32, 16).scale(1.3, 0.5, 1), shell, 0, 0.5, 0))
  const rotors: THREE.Mesh[] = []
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2
    const arm = mesh(new THREE.BoxGeometry(0.42, 0.025, 0.04), shell, Math.cos(a) * 0.2, 0.5, Math.sin(a) * 0.2)
    arm.rotation.y = -a
    g.add(arm)
    g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 16), M.metal(0x333333, 0.3), Math.cos(a) * 0.38, 0.52, Math.sin(a) * 0.38))
    const rotor = mesh(new THREE.BoxGeometry(0.3, 0.004, 0.03), M.matte(0x222222, 0.4), Math.cos(a) * 0.38, 0.56, Math.sin(a) * 0.38)
    rotors.push(rotor)
    g.add(rotor)
  }
  g.add(mesh(new THREE.SphereGeometry(0.02, 8, 8), M.light(0x30ff70, 4), 0.17, 0.5, 0))
  return {
    object: g,
    update: (t) => {
      rotors.forEach((r, i) => {
        r.rotation.y = t * 30 * (i % 2 ? 1 : -1)
      })
    },
  } // opposite pairs
}

// ——— Gourmandise ———
function cookieMesh(r: number) {
  const dough = drawnTex('dough', 256, (c, s) => {
    c.fillStyle = '#c98f4e'
    c.fillRect(0, 0, s, s)
    for (let i = 0; i < 900; i++) {
      c.fillStyle = `rgba(${120 + (i % 60)}, ${70 + (i % 40)}, 30, 0.25)`
      c.fillRect((i * 97) % s, (i * 59) % s, 3, 3)
    }
  })
  const geo = new THREE.SphereGeometry(r, 48, 16).scale(1, 0.22, 1)
  const p = geo.attributes.position!
  for (let i = 0; i < p.count; i++) {
    const k = 1 + 0.03 * Math.sin(p.getX(i) * 40) * Math.cos(p.getZ(i) * 37) // cracked, uneven surface
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k)
  }
  geo.computeVertexNormals()
  const g = new THREE.Group().add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: dough, roughness: 0.85, bumpMap: dough, bumpScale: 2 })))
  const choc = M.matte(0x3b2012, 0.35)
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4
    const d = r * 0.75 * Math.sqrt((i + 0.5) / 14)
    g.add(mesh(new THREE.DodecahedronGeometry(r * 0.09), choc, Math.cos(a) * d, r * 0.2, Math.sin(a) * d))
  }
  return g
}
function cookie(): Model {
  const c = cookieMesh(0.38)
  c.rotation.x = 1.2
  c.position.y = 0.5
  return { object: new THREE.Group().add(c) }
}

// Laboratoire des cookies: standing cookie, chip face towards the visitor (+z), base on y = 0.
function labCookie(): Model {
  const r = 0.55
  const c = cookieMesh(r)
  c.rotation.x = Math.PI / 2
  c.position.y = r
  return { object: new THREE.Group().add(c) }
}

function macarons(): Model {
  const g = new THREE.Group()
  const colors = [0xf2b8c6, 0xb9e0a5, 0xf7d58b, 0xc6b3e6, 0x8a5a3c]
  colors.forEach((c, i) => {
    const y = 0.08 + i * 0.13
    const shell = new THREE.MeshStandardMaterial({ color: c, roughness: 0.55 })
    for (const s of [-1, 1]) g.add(mesh(new THREE.SphereGeometry(0.15, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.35, 1).rotateX(s < 0 ? Math.PI : 0), shell, 0, y + s * 0.025, 0))
    g.add(mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.04, 32), M.matte(0xfaf3e8, 0.5), 0, y, 0))
  })
  return { object: g }
}

function chocolateBar(): Model {
  const g = new THREE.Group()
  const choc = new THREE.MeshStandardMaterial({ color: 0x4a2716, roughness: 0.28 })
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 3; j++) {
      g.add(mesh(new THREE.BoxGeometry(0.15, 0.05, 0.15), choc, -0.24 + i * 0.16, 0.5, -0.16 + j * 0.16))
      g.add(mesh(new THREE.BoxGeometry(0.12, 0.02, 0.12), choc, -0.24 + i * 0.16, 0.53, -0.16 + j * 0.16))
    }
  g.add(mesh(new THREE.BoxGeometry(0.66, 0.06, 0.52), M.metal(0xc0c4c8, 0.35), 0.4, 0.49, 0)) // foil
  g.rotation.x = 0.9
  return { object: g }
}

// ——— Jeux ———
function roulette(): Model {
  const g = new THREE.Group()
  g.add(lathe([[0, 0], [0.48, 0], [0.5, 0.06], [0.47, 0.1], [0.4, 0.06], [0.3, 0.05], [0, 0.05]], M.wood(0x4a2a17), 64).translateY(0.3))
  const nums = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26]
  const wheelTex = drawnTex('roulette', 1024, (c, s) => {
    const cx = s / 2
    nums.forEach((n, i) => {
      const a0 = (i / 37) * Math.PI * 2
      let pocketColor = '#9e1b1b'
      if (n === 0) pocketColor = '#167a3a'
      else if (i % 2) pocketColor = '#141414'
      c.fillStyle = pocketColor
      c.beginPath()
      c.moveTo(cx, cx)
      c.arc(cx, cx, cx, a0, a0 + (Math.PI * 2) / 37)
      c.fill()
      c.save()
      c.translate(cx, cx)
      c.rotate(a0 + Math.PI / 37 + Math.PI / 2)
      c.fillStyle = '#f4ead2'
      c.font = 'bold 34px Georgia'
      c.textAlign = 'center'
      c.fillText(String(n), 0, -cx * 0.86)
      c.restore()
    })
    c.fillStyle = '#5a3a1e'
    c.beginPath()
    c.arc(cx, cx, cx * 0.62, 0, Math.PI * 2)
    c.fill()
  })
  const wheel = mesh(new THREE.CircleGeometry(0.4, 74).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: wheelTex, roughness: 0.3 }), 0, 0.36, 0)
  const turret = mesh(new THREE.ConeGeometry(0.08, 0.12, 24), M.metal(0xd4af37, 0.2), 0, 0.42, 0)
  const ball = mesh(new THREE.SphereGeometry(0.022, 16, 12), M.ceramic(), 0, 0.38, 0)
  g.add(wheel, turret, ball)
  return {
    object: g,
    update: (t) => {
      wheel.rotation.y = t * 0.8
      ball.position.set(Math.cos(-t * 2.2) * 0.33, 0.38, Math.sin(-t * 2.2) * 0.33)
    },
  }
}

function die(size: number) {
  const g = new THREE.Group()
  const geo = new THREE.BoxGeometry(size, size, size, 6, 6, 6)
  const p = geo.attributes.position!
  const v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    // Round the corners: push the box toward a sphere near its edges.
    v.fromBufferAttribute(p, i)
    const inner = v.clone().clampScalar(-size * 0.38, size * 0.38)
    v.sub(inner).normalize().multiplyScalar(size * 0.12).add(inner)
    p.setXYZ(i, v.x, v.y, v.z)
  }
  geo.computeVertexNormals()
  g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xf3efe6, roughness: 0.15 })))
  const pip = M.matte(0x1a1a1a, 0.3)
  const faces: [THREE.Vector3, number][] = [[new THREE.Vector3(0, 1, 0), 1], [new THREE.Vector3(0, -1, 0), 6], [new THREE.Vector3(1, 0, 0), 3], [new THREE.Vector3(-1, 0, 0), 4], [new THREE.Vector3(0, 0, 1), 2], [new THREE.Vector3(0, 0, -1), 5]]
  const layout: Record<number, [number, number][]> = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]] }
  for (const [n, count] of faces) {
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n)
    for (const [a, b] of layout[count]!) {
      const d = mesh(new THREE.SphereGeometry(size * 0.08, 12, 8).scale(1, 1, 0.3), pip)
      d.position.set(a * size * 0.25, b * size * 0.25, size * 0.5).applyQuaternion(q)
      d.quaternion.copy(q)
      g.add(d)
    }
  }
  return g
}
function dice(): Model {
  const a = die(0.3)
  a.position.set(-0.2, 0.45, 0)
  a.rotation.set(0.3, 0.5, 0.1)
  const b = die(0.3)
  b.position.set(0.22, 0.45, 0.05)
  b.rotation.set(-0.4, 1.1, 0.6)
  return {
    object: new THREE.Group().add(a, b),
    update: (t) => {
      a.rotation.x = 0.3 + t * 0.7
    },
  }
}

function chips(): Model {
  const g = new THREE.Group()
  const colors = [0x9e1b1b, 0x1b4f9e, 0x167a3a, 0x141414]
  colors.forEach((c, k) => {
    const edge = drawnTex(`chipEdge${c}`, 256, (cx, s) => {
      cx.fillStyle = '#' + c.toString(16).padStart(6, '0')
      cx.fillRect(0, 0, s, s)
      cx.fillStyle = '#f4ead2'
      for (let i = 0; i < 8; i++) cx.fillRect((i * s) / 8, 0, s / 24, s)
    })
    const m = new THREE.MeshStandardMaterial({ map: edge, roughness: 0.35 })
    const n = 4 + k * 2
    for (let i = 0; i < n; i++) g.add(mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.035, 40), m, -0.3 + k * 0.2, 0.28 + i * 0.037, (k % 2) * 0.1))
  })
  return { object: g }
}

// ——— Commodités ———
function toilet(): Model {
  const g = new THREE.Group()
  const porcelain = M.ceramic()
  g.add(lathe([[0, 0], [0.14, 0], [0.12, 0.2], [0.24, 0.4], [0.25, 0.43], [0, 0.43]], porcelain).translateY(0.02))
  const seat = mesh(new THREE.TorusGeometry(0.2, 0.025, 12, 48).rotateX(Math.PI / 2).scale(1, 1, 1.2), M.wood(0x6b4426), 0, 0.46, 0)
  g.add(seat)
  g.add(mesh(new THREE.BoxGeometry(0.44, 0.34, 0.16), porcelain, 0, 0.62, -0.28))
  g.add(mesh(new THREE.BoxGeometry(0.46, 0.03, 0.18), porcelain, 0, 0.8, -0.28))
  g.add(mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.04, 16).rotateZ(Math.PI / 2), M.metal(0xc9a24a, 0.2), 0.24, 0.72, -0.24))
  return { object: g }
}

// PLACEHOLDER of the toilet room's centrepiece (ToiletRoom.vue): toilet + nacre scallop shell slowly turning
// beside it. To use the real file instead, add an entry for 'toilette-coquillage' in data/assets.ts.
function shellToilet(): Model {
  const g = new THREE.Group()
  g.add(toilet().object)
  const nacre = new THREE.MeshPhysicalMaterial({ color: 0xf6e9e0, roughness: 0.25, iridescence: 1, iridescenceIOR: 1.6, side: THREE.DoubleSide })
  const shell = new THREE.Group()
  // Fan of ribs over a cupped half disc, hinge at the bottom.
  shell.add(mesh(new THREE.SphereGeometry(0.2, 32, 8, -Math.PI / 2, Math.PI, 0, 0.9).scale(1, 1, 0.35).rotateX(-Math.PI / 2), nacre, 0, 0, 0))
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 2 + ((i + 0.5) / 9) * Math.PI
    const rib = mesh(new THREE.CylinderGeometry(0.008, 0.014, 0.19, 8), nacre, Math.sin(a) * 0.09, Math.cos(a) * 0.09, 0.03)
    rib.rotation.z = -a
    shell.add(rib)
  }
  shell.add(mesh(new THREE.BoxGeometry(0.09, 0.04, 0.03), nacre, 0, -0.01, 0.01)) // hinge "ears"
  const pivot = new THREE.Group().add(shell)
  pivot.position.set(0.42, 0.72, 0.12)
  g.add(pivot)
  return {
    object: g,
    update: (t, active) => {
      pivot.rotation.y = t * (active ? 0.9 : 0.4)
    },
  }
}

function paperRoll(): Model {
  const g = new THREE.Group()
  const roll = lathe([[0.05, -0.12], [0.16, -0.12], [0.16, 0.12], [0.05, 0.12], [0.05, -0.12]], M.matte(0xfbfaf6, 0.9))
  roll.rotation.z = Math.PI / 2
  roll.position.y = 0.55
  g.add(roll)
  g.add(mesh(new THREE.BoxGeometry(0.24, 0.32, 0.004), M.matte(0xfbfaf6, 0.9), 0, 0.4, 0.158)) // the sheet hanging down
  g.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.34, 12).rotateZ(Math.PI / 2), M.metal(0xc9a24a, 0.2), 0, 0.55, 0))
  return { object: g }
}

function faucet(): Model {
  const g = new THREE.Group()
  const brass = M.metal(0xc9a24a, 0.18)
  g.add(mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.4, 32), brass, 0, 0.2, 0))
  g.add(mesh(new THREE.TorusGeometry(0.15, 0.035, 16, 32, Math.PI), brass, 0.15, 0.4, 0))
  g.add(mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.08, 24), brass, 0.3, 0.36, 0))
  const handle = mesh(new THREE.BoxGeometry(0.22, 0.025, 0.025), brass, 0, 0.45, 0)
  g.add(handle)
  const drop = mesh(new THREE.SphereGeometry(0.018, 16, 12).scale(1, 1.4, 1), new THREE.MeshStandardMaterial({ color: 0xcfe8ff, roughness: 0, transparent: true, opacity: 0.7 }), 0.3, 0.3, 0)
  g.add(drop)
  return {
    object: g,
    update: (t) => {
      drop.position.y = 0.3 - ((t * 0.6) % 1) * 0.3
    },
  }
}

// ——— Culture Internet ———
function cursor(): Model {
  const s = new THREE.Shape().moveTo(0, 0).lineTo(0, -0.62).lineTo(0.15, -0.48).lineTo(0.26, -0.72).lineTo(0.34, -0.68).lineTo(0.23, -0.45).lineTo(0.42, -0.45).closePath()
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3 })
  const arrow = new THREE.Mesh(geo, M.ceramic(0xfafafa))
  const outline = new THREE.Mesh(geo.clone().scale(1.08, 1.06, 0.8).translate(-0.012, 0.02, 0.008), M.matte(0x111111, 0.4))
  const g = new THREE.Group().add(outline, arrow)
  g.position.set(-0.15, 0.85, 0)
  return { object: new THREE.Group().add(g) }
}

function modem(): Model {
  const g = new THREE.Group()
  g.add(mesh(new THREE.BoxGeometry(0.62, 0.12, 0.42), M.matte(0xd9d4c4, 0.5), 0, 0.36, 0))
  const leds = [0xff3030, 0x30ff60, 0x30ff60, 0xffc030, 0x30ff60].map((c, i) => {
    const m = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: c, emissiveIntensity: 2 })
    g.add(mesh(new THREE.SphereGeometry(0.012, 10, 8), m, -0.2 + i * 0.08, 0.36, 0.212))
    return m
  })
  g.add(mesh(new THREE.BoxGeometry(0.6, 0.012, 0.02), M.matte(0x333333, 0.5), 0, 0.33, 0.21))
  return {
    object: g,
    update: (t) => {
      leds.forEach((m, i) => {
        if (i === 0) m.emissiveIntensity = 2
        else m.emissiveIntensity = Math.sin(t * (7 + i * 3) + i) > 0.2 ? 3 : 0.1
      })
    },
  } // data lights flicker
}

function emoji(): Model {
  const g = new THREE.Group()
  g.add(mesh(new THREE.SphereGeometry(0.32, 64, 32), new THREE.MeshStandardMaterial({ color: 0xffc83a, roughness: 0.35 }), 0, 0.55, 0))
  const dark = M.matte(0x4a2a10, 0.4)
  for (const s of [-1, 1]) {
    const eye = mesh(new THREE.TorusGeometry(0.06, 0.018, 8, 16, Math.PI), dark, s * 0.11, 0.62, 0.29) // squinting ^ ^
    g.add(eye)
  }
  const mouth = mesh(new THREE.SphereGeometry(0.15, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1, 0.7, 0.4), dark, 0, 0.5, 0.27)
  g.add(mouth)
  const tearMat = new THREE.MeshStandardMaterial({ color: 0x5ab8ff, roughness: 0.05, emissive: 0x2a78c0, emissiveIntensity: 0.3 })
  const tears = [-1, 1].map((s) => {
    const t = mesh(new THREE.SphereGeometry(0.05, 16, 12).scale(1, 1.4, 0.6), tearMat, s * 0.3, 0.55, 0.12)
    g.add(t)
    return t
  })
  return {
    object: g,
    update: (t) => {
      tears.forEach((d, i) => {
        d.position.y = 0.6 - ((t * 0.5 + i * 0.5) % 1) * 0.3
      })
    },
  }
}

function portraitMbappe(): Model {
  return framedPortrait({
    key: 'mbappe',
    imagePath: '/textures/sport/mbappe.jpg',
    athleteName: 'Kylian Mbappé',
    sportTag: 'Football · Icône contemporaine',
    subtitle: 'Champion du monde 2018 · Capitaine des Bleus',
    cartelLines: ['KYLIAN MBAPPÉ', 'Football · Attaquant international', 'Champion du monde 2018 · N°10'],
    accentColor: '#3b82f6',
    bgStart: '#10214a',
    bgEnd: '#1e3a8a',
    emblem: 'football',
  })
}

function portraitMarchand(): Model {
  return framedPortrait({
    key: 'marchand',
    imagePath: '/textures/sport/marchand.jpg',
    athleteName: 'Léon Marchand',
    sportTag: 'Natation · Légende olympique',
    subtitle: '4 médailles d’or aux JO de Paris 2024',
    cartelLines: ['LÉON MARCHAND', 'Natation · 4 nages & Papillon', 'Quadruple champion olympique 2024'],
    accentColor: '#38bdf8',
    bgStart: '#0c3559',
    bgEnd: '#0369a1',
    emblem: 'swimming',
  })
}

export const buildModel: Record<ModelKind, () => Model> = {
  woodWheel,
  engine,
  gearbox,
  battery,
  discus,
  halteres,
  football,
  portraitMbappe,
  portraitMarchand,
  sportComputer: sportComputerDesk,
  smartphone,
  chip,
  drone,
  cookie,
  labCookie,
  macarons,
  chocolateBar,
  roulette,
  dice,
  chips,
  toilet,
  paperRoll,
  faucet,
  shellToilet,
  cursor,
  modem,
  emoji,
  supra,
  delorean,
  f1,
  amphibious,
  flyingCar,
  inflatableCar,
}

export { cookieMesh, die }
