import * as THREE from 'three'
import { M, flutedMarble, worldUV } from './materials'
import { LIGHTING } from './lighting'

// Greek building blocks shared by the exterior, the gallery and the rooms, so all spaces read as one museum.

export const marble = (tint?: number) => M.marble(tint)

export function box(w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) {
  const me = new THREE.Mesh(worldUV(new THREE.BoxGeometry(w, h, d)), m)
  me.position.set(x, y, z)
  return me
}

export function cyl(rTop: number, rBottom: number, h: number, m: THREE.Material, x = 0, y = 0, z = 0, seg = 48) {
  const me = new THREE.Mesh(worldUV(new THREE.CylinderGeometry(rTop, rBottom, h, seg), 1), m)
  me.position.set(x, y, z)
  return me
}

// Doric column standing on y=0, total height h: square plinth, fluted tapering shaft, echinus, abacus.
export function column(h: number, r: number, m: THREE.Material = M.marble(), shaftMat: THREE.Material = flutedMarble()) {
  const g = new THREE.Group()
  const base = r * 0.6
  const shaftTop = h - r * 1.1
  g.add(box(r * 2.7, base * 0.5, r * 2.7, m, 0, base * 0.25))
  g.add(cyl(r * 1.15, r * 1.25, base * 0.5, m, 0, base * 0.75)) // torus-like base moulding
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.86, r, shaftTop - base, 48, 1), shaftMat)
  shaft.position.y = (base + shaftTop) / 2
  g.add(shaft)
  g.add(cyl(r * 0.92, r * 0.88, r * 0.12, m, 0, shaftTop + r * 0.06)) // necking ring
  g.add(cyl(r * 1.32, r * 0.9, r * 0.38, m, 0, shaftTop + r * 0.31))
  g.add(box(r * 2.9, r * 0.6, r * 2.9, m, 0, h - r * 0.3))
  return g
}

// Triangular pediment, base centred on y=0, facing +z.
export function pediment(w: number, h: number, d: number, m: THREE.Material) {
  const s = new THREE.Shape().moveTo(-w / 2, 0).lineTo(w / 2, 0).lineTo(0, h).closePath()
  const geo = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2)
  geo.computeVertexNormals()
  return new THREE.Mesh(worldUV(geo), m)
}

export interface SignStyle {
  fg?: string // letter colour
  bg?: string // plate colour; omit for letters only (decal)
  font?: string
  glow?: number // emissive strength, for neon/backlit letters
  metal?: boolean // gilded/brushed letters that reflect the environment
  shadow?: boolean // carved look: dark lower edge, light upper edge
  border?: string // framed plate (enamel signs)
}

// Text plane facing +z. Lines split on '\n'; the font shrinks until every line fits.
export function sign(text: string, w: number, h: number, st: SignStyle = {}) {
  const c = document.createElement('canvas')
  c.width = 2048
  c.height = Math.max(64, Math.round((2048 * h) / w))
  const g = c.getContext('2d')!
  if (st.bg) {
    g.fillStyle = st.bg
    g.fillRect(0, 0, c.width, c.height)
  }
  if (st.border) {
    g.strokeStyle = st.border
    g.lineWidth = c.height * 0.05
    g.strokeRect(c.height * 0.08, c.height * 0.08, c.width - c.height * 0.16, c.height - c.height * 0.16)
  }
  const lines = text.split('\n')
  const font = st.font ?? `600 SIZEpx 'Cormorant Garamond', 'Trajan Pro', Georgia, 'Times New Roman', serif`
  let size = (c.height / lines.length) * 0.78
  const setFont = () => {
    g.font = font.replace('SIZE', String(size))
  }
  setFont()
  while (Math.max(...lines.map((l) => g.measureText(l).width)) > c.width * 0.92) {
    size *= 0.94
    setFont()
  }
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  const step = c.height / lines.length
  lines.forEach((l, i) => {
    const y = step * (i + 0.5)
    if (st.shadow) {
      g.fillStyle = 'rgba(0,0,0,0.45)'
      g.fillText(l, c.width / 2, y + size * 0.05)
      g.fillStyle = 'rgba(255,255,255,0.35)'
      g.fillText(l, c.width / 2, y - size * 0.03)
    }
    g.fillStyle = st.fg ?? '#3b2f22'
    g.fillText(l, c.width / 2, y)
  })
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    transparent: !st.bg,
    alphaTest: st.bg ? 0 : 0.1,
    // Lettering is never a mirror: a full metal sign shows the reflected room instead of its words.
    roughness: st.metal ? 0.45 : 0.75,
    metalness: st.metal ? 0.35 : 0,
    envMapIntensity: 0.6,
    emissive: st.glow ? 0xffffff : 0x000000,
    emissiveMap: st.glow ? tex : null,
    emissiveIntensity: Math.min(st.glow ?? 0, LIGHTING.textGlow), // below bloom: no halo over the letters
  })
  const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat)
  me.userData.noCast = !st.bg
  return me
}

// Box seen from the inside (walls, polished floor, ceiling). Never casts shadows: it would block every light.
export function hallShell(w: number, h: number, d: number, wall: THREE.Material, floor: THREE.Material, ceiling: THREE.Material = M.plaster(0xf1ece2)) {
  const geo = worldUV(new THREE.BoxGeometry(w, h, d), 2.5)
  const side = (m: THREE.Material) => {
    const c = m.clone()
    c.side = THREE.BackSide
    return c
  }
  const wallMat = side(wall)
  const shell = new THREE.Mesh(geo, [wallMat, wallMat, side(ceiling), side(floor), wallMat, wallMat])
  shell.position.y = h / 2
  shell.userData.noCast = true
  return shell
}
