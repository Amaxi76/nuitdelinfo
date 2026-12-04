import * as THREE from 'three'
import { box, cyl, hallShell, sign } from '../architecture'
import { LIGHTING } from '../lighting'
import { M, drawnTex, hash } from '../materials'
import { FX, wallFrame, type Stage, type Stand } from '../scenography'

// International motor-show hall: black gloss floor, brushed-metal walls, backlit glazing, LED coves,
// big circular platforms. Black marble corner columns keep the museum's Greek thread.
const R = 30
const H = 8
const dark = () => M.metal(0x141518, 0.35)
const led = () => M.light(0xffffff, 2.4)

function ring(r: number, y: number) {
  const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.014, 8, 96).rotateX(Math.PI / 2), led())
  t.position.y = y
  return t
}

function platform(r: number): Stand {
  const g = new THREE.Group()
  g.add(cyl(r, r + 0.06, 0.14, dark(), 0, 0.07, 0, 96))
  g.add(cyl(r - 0.12, r - 0.12, 0.03, M.matte(0x0b0b0c, 0.12), 0, 0.155, 0, 96))
  g.add(ring(r + 0.035, 0.12))
  return { object: g, top: 0.17 }
}

const paddockTex = () =>
  drawnTex('paddock', 512, (g, s) => {
    g.fillStyle = '#2a2b2e'
    g.fillRect(0, 0, s, s)
    for (let i = 0; i < 9000; i++) {
      const v = 30 + hash(i, 1, 7) * 40
      g.fillStyle = `rgb(${v},${v},${v + 2})`
      g.fillRect(hash(i, 2, 7) * s, hash(i, 3, 7) * s, 2, 2)
    }
    // Kerb around the edge, grid slot and pole number in the middle.
    const segs = 36
    for (let i = 0; i < segs; i++) {
      g.strokeStyle = i % 2 ? '#f2f2f2' : '#d0202a'
      g.lineWidth = s * 0.05
      g.beginPath()
      g.arc(s / 2, s / 2, s * 0.47, (i / segs) * 2 * Math.PI, ((i + 1) / segs) * 2 * Math.PI)
      g.stroke()
    }
    g.strokeStyle = '#f2f2f2'
    g.lineWidth = s * 0.012
    g.strokeRect(s * 0.3, s * 0.2, s * 0.4, s * 0.6)
    g.fillStyle = '#f2f2f2'
    g.font = `bold ${s * 0.12}px Helvetica, Arial, sans-serif`
    g.textAlign = 'center'
    g.fillText('P1', s / 2, s * 0.9)
  })

export const showroom: Stage = {
  size: R,
  height: H,
  doorScale: 1.7,
  shadows: false, // soft contact shadows instead: a dozen shadow-casting spots would cost a pass each per frame
  fx: (kind) => (kind === 'plinth' ? { ...FX.object, halo: 0xdfeaff } : FX.vehicle),
  get plaque() { // lazy: materials need a canvas, which only exists in the browser
    return { style: { fg: '#f2f4f7', bg: '#15171b', font: `500 SIZEpx 'Helvetica Neue', Helvetica, Arial, sans-serif` }, post: M.brushed(0x2a2c30) }
  },

  build(scene, room) {
    scene.background = new THREE.Color(0x0b0b0c)
    scene.add(hallShell(R, H, R, M.brushed(0x7b7f85), M.floor(0x17171a, 0x3b3b42), M.matte(0x101113, 0.9)))
    scene.add(new THREE.HemisphereLight(0xdfe6ff, 0x1a1a1e, 0.35))
    const joint = M.matte(0x1a1b1e, 0.5)
    const place = (o: THREE.Object3D, w: number, side: number, depth: number, y: number) => {
      const f = wallFrame(w)
      o.position.copy(f.fwd).multiplyScalar(depth).addScaledVector(f.right, side).setY(y)
      o.rotation.y = f.yaw
      return scene.add(o)
    }
    for (let w = 0; w < 4; w++) {
      for (let x = -R / 2 + 2.4; x < R / 2; x += 2.4) place(box(0.05, H, 0.04, joint), w, x, R / 2 - 0.02, H / 2) // panel joints
      if (w === 3) continue // exit wall
      // Backlit glazing behind the cars, kept below bloom so it reads as frosted glass, not a lamp.
      for (const x of [-12, -6, 0, 6, 12]) {
        place(box(2.2, 4.4, 0.02, M.light(0xe9f0ff, LIGHTING.backlight)), w, x, R / 2 - 0.06, 2.8)
        place(box(2.2, 4.4, 0.02, M.glass(0xdfe8f0)), w, x, R / 2 - 0.14, 2.8)
        for (const dx of [-1.12, 1.12]) place(box(0.06, 4.5, 0.12, dark()), w, x + dx, R / 2 - 0.12, 2.8)
      }
      const title = sign(room.walls![w]!.title.toUpperCase(), 12, 0.75, { fg: '#eef2f6', glow: LIGHTING.textGlow, font: `300 SIZEpx 'Helvetica Neue', Helvetica, Arial, sans-serif` })
      place(box(13, 1.3, 0.06, M.matte(0x0e0f11, 0.5)), w, 0, R / 2 - 0.2, 6.4) // dark fascia so the lettering always reads
      place(title, w, 0, R / 2 - 0.25, 6.4)
    }
    // Indirect ceiling: a floating dark panel; the true ceiling around it is washed by hidden coves, so the light
    // reads as one soft glowing margin, never as strips. Low emissive (below bloom) and a few recessed downlights.
    const P = R - 7 // floating panel side
    const panel = box(P, 0.3, P, M.matte(0x141517, 0.85), 0, H - 0.75, 0)
    panel.userData.noCast = true
    scene.add(panel)
    const wash = new THREE.Mesh(new THREE.PlaneGeometry(R, R).rotateX(Math.PI / 2), M.light(0xeef2ff, 0.55))
    wash.position.y = H - 0.02
    wash.userData.noCast = true
    scene.add(wash)
    const downlight = M.light(0xfff6ea, 1.2)
    for (let x = -P / 2 + 3; x < P / 2; x += 4.5)
      for (let z = -P / 2 + 3; z < P / 2; z += 4.5) {
        const d = cyl(0.09, 0.09, 0.02, downlight, x, H - 0.91, z, 24)
        d.userData.noCast = true
        scene.add(d)
      }
  },

  stand(kind, r) {
    if (kind === 'none') return { object: new THREE.Group(), top: 0 }
    if (kind === 'plinth') {
      const g = new THREE.Group()
      const k = r * 0.82
      g.add(cyl(k + 0.06, k + 0.08, 0.04, dark(), 0, 0.02, 0))
      g.add(cyl(k, k + 0.04, 0.96, M.brushed(0x2a2c30), 0, 0.5, 0))
      g.add(cyl(k + 0.04, k + 0.04, 0.04, M.matte(0x0d0d0f, 0.2), 0, 1.0, 0))
      g.add(cyl(k - 0.06, k - 0.06, 0.006, M.light(0xdfeaff, LIGHTING.backlight), 0, 1.022, 0)) // the plinth's own light
      g.add(ring(k + 0.045, 1.0))
      return { object: g, top: 1.025 }
    }
    const p = platform(r)
    if (kind === 'paddock') {
      const top = new THREE.Mesh(new THREE.CylinderGeometry(r - 0.12, r - 0.12, 0.031, 96), [M.matte(0x0b0b0c, 0.12), new THREE.MeshStandardMaterial({ map: paddockTex(), roughness: 0.85 }), M.matte(0x0b0b0c)])
      top.position.y = 0.156
      p.object.add(top)
      const tyre = M.matte(0x151515, 0.9)
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) p.object.add(cyl(0.32, 0.32, 0.22, tyre, s * (r - 0.55), 0.29 + i * 0.23, -(r - 0.7), 32))
      return p
    }
    if (kind === 'pool') {
      // Water basin: the car floats in it and the surface keeps moving.
      const g = p.object
      const wall = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.42, 96, 1, true), dark())
      wall.position.y = 0.38
      wall.material = (wall.material as THREE.Material).clone()
      ;(wall.material as THREE.Material).side = THREE.DoubleSide
      g.add(wall, ring(r + 0.01, 0.6))
      g.add(cyl(r - 0.1, r - 0.1, 0.02, M.tiles(0x2f7f9a, 0x1d4f60, 6, 1), 0, 0.17, 0, 96))
      const geo = new THREE.RingGeometry(0, r - 0.02, 72, 14).rotateX(-Math.PI / 2)
      const base = Float32Array.from(geo.attributes.position!.array)
      const water = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x1b6d8c, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.78 }))
      water.position.y = 0.5
      water.userData.noCast = true
      g.add(water)
      const pos = geo.attributes.position as THREE.BufferAttribute
      return {
        object: g,
        top: 0.17,
        update: (t) => {
          for (let i = 0; i < pos.count; i++) {
            const x = base[i * 3]!
            const z = base[i * 3 + 2]!
            pos.setY(i, 0.035 * Math.sin(x * 2.2 + t * 1.6) + 0.025 * Math.sin(z * 2.9 - t * 1.2))
          }
          pos.needsUpdate = true
          geo.computeVertexNormals()
        },
      }
    }
    return p
  },
}
