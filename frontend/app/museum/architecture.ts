import * as THREE from 'three'

// Greek building blocks shared by the exterior, the hall and the rooms, so all spaces look like one museum.

// flatShading turns the 16-sided shaft into visible flutes.
export const marble = (color = 0xefe9dc) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, flatShading: true })

export function box(w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) {
  const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)
  me.position.set(x, y, z)
  return me
}

// Doric column standing on y=0, total height h.
export function column(h: number, r: number, m: THREE.Material = marble()) {
  const g = new THREE.Group()
  // Stack: base 0.6r, shaft, echinus 0.5r, abacus 0.6r.
  const base = r * 0.6
  const shaftTop = h - r * 1.1
  g.add(box(r * 2.6, base, r * 2.6, m, 0, base / 2))
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.85, r, shaftTop - base, 16), m)
  shaft.position.y = (base + shaftTop) / 2
  g.add(shaft)
  const echinus = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.3, r * 0.85, r * 0.5, 16), m)
  echinus.position.y = shaftTop + r * 0.25
  g.add(echinus)
  g.add(box(r * 2.8, r * 0.6, r * 2.8, m, 0, h - r * 0.3))
  return g
}

// Triangular pediment, base centred on y=0, facing +z.
export function pediment(w: number, h: number, d: number, m: THREE.Material) {
  const s = new THREE.Shape().moveTo(-w / 2, 0).lineTo(w / 2, 0).lineTo(0, h).closePath()
  const geo = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2)
  return new THREE.Mesh(geo, m)
}

// Engraved-looking text on a plane facing +z.
export function textPlane(text: string, w: number, h: number, fg = '#3a2e1f', bg = '#e8e0cc') {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = Math.max(32, Math.round((1024 * h) / w))
  const g = c.getContext('2d')!
  g.fillStyle = bg
  g.fillRect(0, 0, c.width, c.height)
  g.fillStyle = fg
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  let size = c.height * 0.62
  do g.font = `bold ${(size *= 0.92)}px Georgia, 'Times New Roman', serif`
  while (g.measureText(text).width > c.width * 0.9)
  g.fillText(text, c.width / 2, c.height / 2)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }))
}

// Greek doorway (pilasters, lintel, pediment, name plaque) facing +z. userData.panel is the door leaf material.
export function doorway(doorColor: number, accent: number, label: string) {
  const g = new THREE.Group()
  const m = marble()
  const accentMat = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.4, metalness: 0.4 })
  for (const x of [-1.15, 1.15]) {
    const c = column(3.2, 0.17, m)
    c.position.x = x
    g.add(c)
  }
  g.add(box(2.9, 0.32, 0.5, m, 0, 3.36))
  const ped = pediment(3, 0.6, 0.5, accentMat)
  ped.position.y = 3.52
  g.add(ped)
  const panel = new THREE.MeshStandardMaterial({ color: doorColor, roughness: 0.5, metalness: 0.3, emissive: accent, emissiveIntensity: 0 })
  g.add(box(1.7, 3.0, 0.12, panel, 0, 1.5))
  g.add(box(1.4, 2.6, 0.02, accentMat, 0, 1.5, 0.07)) // inlaid frame
  g.add(box(1.25, 2.45, 0.03, panel, 0, 1.5, 0.08))
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 12), accentMat)
  knob.position.set(0.55, 1.4, 0.12)
  g.add(knob)
  const plaque = textPlane(label.toUpperCase(), 2.2, 0.26)
  plaque.position.set(0, 3.36, 0.26)
  g.add(plaque)
  g.userData.panel = panel
  return g
}

// Box seen from the inside. Face order: +x, -x, +y (ceiling), -y (floor), +z, -z.
export function hallShell(w: number, h: number, d: number, wall: number, floor: number, ceiling = 0xf3efe6) {
  const side = (color: number, roughness = 0.9) => new THREE.MeshStandardMaterial({ color, roughness, side: THREE.BackSide })
  const wallMat = side(wall)
  const shell = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [wallMat, wallMat, side(ceiling), side(floor, 0.35), wallMat, wallMat])
  shell.position.y = h / 2
  return shell
}
