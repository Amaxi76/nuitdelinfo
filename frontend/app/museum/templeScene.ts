import * as THREE from 'three'
import { box, cyl, pediment, sign } from '~/museum/architecture'
import { LIGHTING } from '~/museum/lighting'
import { M, drawnTex, fbm, flutedMarble, hash, pixelTex, worldUV } from '~/museum/materials'

// Exterior of the museum: a Greek temple on a podium, reached by a monumental stair across a paved forecourt,
// under a procedural sky with slowly drifting clouds. All geometry and textures are generated here.

export const TEMPLE = {
  CZ: -18, // temple centre
  STEPS: 9,
  RISE: 0.2,
  TREAD: 0.48,
  COL_H: 8,
  COL_R: 0.62,
  get TOP() { return this.STEPS * this.RISE }, // stylobate level
  get FRONT() { return this.CZ + 7.8 }, // front edge of the stylobate
  get STAIR_BASE() { return this.FRONT + this.STEPS * this.TREAD },
  get WALL() { return this.CZ + 2.4 }, // front face of the cella, where the door is
}

const SKY = { zenith: 0x2a74c9, horizon: 0xc4def2 }
const SUN_DIR = new THREE.Vector3(-26, 30, 16).normalize()

// ---------- materials ----------

const rgb = (c: number) => [(c >> 16) & 255, (c >> 8) & 255, c & 255] as const

// Sun-bleached marble: same veins as the gallery marble, but honed and weathered instead of polished.
function weathered(base: THREE.Material) {
  const m = (base as THREE.MeshStandardMaterial).clone()
  m.roughness = 0.62
  m.bumpScale = 1.4
  return m
}

// Courses of cut limestone blocks in running bond (texture covers 4 m).
function ashlar(tint: number) {
  const [r, g, b] = rgb(tint)
  const map = pixelTex(`ashlar${tint}`, 512, (u, v) => {
    const row = Math.floor(v * 6)
    const uu = u * 3 + (row % 2) * 0.5
    const col = Math.floor(uu)
    const fu = uu - col
    const fv = v * 6 - row
    const joint = Math.min(fu, 1 - fu) * 1.33 < 0.012 || Math.min(fv, 1 - fv) < 0.014
    const edge = 1 - 0.12 * Math.pow(Math.max(0, 0.08 - Math.min(fu * 1.33, (1 - fu) * 1.33, fv, 1 - fv)) / 0.08, 2)
    const k = joint ? 0.72 : (0.94 + 0.06 * hash(col % 3, row, 7)) * (0.9 + 0.12 * fbm(u, v, 8, 17)) * edge
    return [r * k, g * k, b * k]
  })
  return new THREE.MeshStandardMaterial({ map, roughness: 0.9, bumpMap: map, bumpScale: 1.6 })
}

// Large square paving slabs, every other row offset (texture covers 6 m: 4 × 1.5 m slabs).
function paving(tint: number) {
  const [r, g, b] = rgb(tint)
  const map = pixelTex(`paving${tint}`, 512, (u, v) => {
    const row = Math.floor(v * 4)
    const uu = u * 4 + (row % 2) * 0.5
    const fu = uu - Math.floor(uu)
    const fv = v * 4 - row
    if (Math.min(fu, 1 - fu, fv, 1 - fv) < 0.008) return [r * 0.6, g * 0.58, b * 0.55]
    const k = (0.9 + 0.12 * hash(Math.floor(uu) % 4, row, 11)) * (0.86 + 0.2 * fbm(u, v, 12, 23))
    return [r * k, g * k, b * k]
  })
  return new THREE.MeshStandardMaterial({ map, roughness: 0.92, bumpMap: map, bumpScale: 1.2 })
}

// Greek key (meander) on a band, one key per square cell; UVs are scaled so cells stay square.
function meanderBand(w: number, h: number) {
  const tex = drawnTex('meander', 256, (g, s) => {
    g.fillStyle = '#efe6d2'
    g.fillRect(0, 0, s, s)
    g.strokeStyle = '#a88334'
    g.lineWidth = s * 0.09
    g.lineCap = 'square'
    const p = (pts: number[][]) => {
      g.beginPath()
      pts.forEach(([x, y], i) => (i ? g.lineTo(x! * s, y! * s) : g.moveTo(x! * s, y! * s)))
      g.stroke()
    }
    p([[0, 0.06], [1, 0.06]])
    p([[0, 0.94], [1, 0.94]])
    p([[0, 0.78], [1, 0.78]])
    p([[0.72, 0.78], [0.72, 0.22], [0.16, 0.22], [0.16, 0.62], [0.5, 0.62], [0.5, 0.4]])
  })
  const geo = new THREE.PlaneGeometry(w, h)
  const uv = geo.attributes.uv!
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * (w / h))
  return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.15, bumpMap: tex, bumpScale: 0.8 }))
}

// Soft radial spot used for the door halo and the dust motes.
const glowTex = () =>
  drawnTex('softglow', 128, (g, s) => {
    const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2)
    gr.addColorStop(0, 'rgba(255,255,255,1)')
    gr.addColorStop(0.4, 'rgba(255,255,255,0.35)')
    gr.addColorStop(1, 'rgba(255,255,255,0)')
    g.clearRect(0, 0, s, s)
    g.fillStyle = gr
    g.fillRect(0, 0, s, s)
  })

// ---------- sky ----------

function buildSky() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uZenith: { value: new THREE.Color(SKY.zenith) },
      uHorizon: { value: new THREE.Color(SKY.horizon) },
      uSunDir: { value: SUN_DIR.clone() },
      uSun: { value: new THREE.Color(0xfff0d4) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform vec3 uZenith, uHorizon, uSunDir, uSun;
      varying vec3 vDir;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
      }
      float fbm(vec2 p) {
        float s = 0.0, a = 0.5;
        for (int i = 0; i < 6; i++) { s += a * noise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; }
        return s;
      }
      void main() {
        vec3 d = normalize(vDir);
        float h = max(d.y, 0.0);
        vec3 sky = mix(uHorizon, uZenith, pow(h, 0.5)) * 1.25;
        float sd = max(dot(d, uSunDir), 0.0);
        sky += uSun * (pow(sd, 6.0) * 0.3 + pow(sd, 600.0) * 2.0);
        // Cumulus on a flat layer above the scene, drifting slowly; a second sample nudged towards the sun shades them.
        vec2 p = d.xz / (d.y + 0.1) * 0.55 + vec2(uTime * 0.006, uTime * 0.002);
        float n = fbm(p * 1.6);
        float lit = fbm(p * 1.6 + uSunDir.xz * 0.08);
        float cover = smoothstep(0.5, 0.78, n) * smoothstep(0.0, 0.22, d.y);
        float shade = clamp(0.55 + (n - lit) * 3.0 + (n - 0.5) * 0.8, 0.0, 1.0);
        vec3 cloud = mix(vec3(0.55, 0.6, 0.7), vec3(1.08, 1.04, 0.98), shade);
        cloud += uSun * pow(sd, 10.0) * 0.4;
        gl_FragColor = vec4(mix(sky, cloud, cover * 0.95), 1.0);
      }`,
  })
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 48, 24), mat)
  sky.userData.noCast = true
  sky.renderOrder = -1
  return { sky, uniforms: mat.uniforms }
}

// ---------- architecture ----------

type Pt = [number, number]
const lathe = (pts: Pt[], m: THREE.Material, seg = 48) =>
  new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg), m)

// Points of a half-round moulding (torus profile) bulging outwards.
function torusArc(cx: number, cy: number, r: number, out: Pt[], from = -Math.PI / 2, to = Math.PI / 2, n = 8) {
  for (let i = 0; i <= n; i++) {
    const a = from + ((to - from) * i) / n
    out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)])
  }
}

// Doric column with an Attic base (plinth, torus, scotia, torus), fluted shaft with entasis,
// annulets, echinus and abacus. Stands on y = 0.
function templeColumn(h: number, r: number, m: THREE.Material, shaftMat: THREE.Material) {
  const g = new THREE.Group()
  const plinth = r * 0.35
  g.add(box(r * 2.7, plinth, r * 2.7, m, 0, plinth / 2))
  const base: Pt[] = [[0, 0]]
  torusArc(1.25, 0.14, 0.14, base)
  torusArc(1.2, 0.39, 0.09, base, -Math.PI / 2, -1.5 * Math.PI)
  torusArc(1.1, 0.56, 0.09, base)
  base.push([1.0, 0.66], [0, 0.66])
  const baseMesh = lathe(base.map(([x, y]) => [x * r, y * r]), m)
  baseMesh.position.y = plinth
  g.add(baseMesh)

  const y0 = plinth + 0.66 * r
  const capH = r * 0.95
  const shaftH = h - y0 - capH
  const shaft: Pt[] = []
  for (let i = 0; i <= 12; i++) {
    const t = i / 12
    shaft.push([r * (1 - 0.15 * Math.pow(t, 1.4) + 0.025 * Math.sin(Math.PI * t)), t * shaftH])
  }
  const shaftMesh = lathe(shaft, shaftMat, 64)
  shaftMesh.position.y = y0
  g.add(shaftMesh)

  const top = y0 + shaftH
  const rt = r * 0.85
  const cap: Pt[] = [[0, 0], [rt, 0], [rt, 0.06 * r]]
  for (let k = 0; k < 3; k++) torusArc(rt + 0.02 * r, 0.1 * r + k * 0.07 * r, 0.025 * r, cap, -Math.PI / 2, Math.PI / 2, 4)
  for (let i = 0; i <= 10; i++) {
    const t = i / 10 // echinus: a cushion swelling out to carry the abacus
    cap.push([rt + (1.42 * r - rt) * Math.sin((t * Math.PI) / 2), 0.32 * r + t * t * 0.3 * r])
  }
  cap.push([1.38 * r, 0.64 * r], [0, 0.64 * r])
  const capMesh = lathe(cap, m)
  capMesh.position.y = top
  g.add(capMesh)
  g.add(box(r * 2.9, h - top - 0.64 * r, r * 2.9, m, 0, (h + top + 0.64 * r) / 2))
  return g
}

// Palmette acroterion: a fan of gilded leaves on a marble block.
function palmette(scale: number, stone: THREE.Material, gold: THREE.Material) {
  const g = new THREE.Group()
  g.add(box(0.9, 0.35, 0.6, stone, 0, 0.175, 0))
  const leaf = new THREE.SphereGeometry(1, 16, 10)
  for (let i = -3; i <= 3; i++) {
    const a = (i * Math.PI) / 9
    const l = new THREE.Mesh(leaf, gold)
    l.scale.set(0.11, i === 0 ? 0.62 : 0.52 - Math.abs(i) * 0.04, 0.06)
    l.position.set(Math.sin(a) * 0.45, 0.35 + Math.cos(a) * 0.45, 0)
    l.rotation.z = -a
    g.add(l)
  }
  for (const s of [-1, 1]) {
    const volute = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.04, 8, 20), gold)
    volute.position.set(s * 0.25, 0.45, 0)
    g.add(volute)
  }
  g.scale.setScalar(scale)
  return g
}

// Sun emblem carved in the tympanum: gilded disc and rays inside a marble laurel wreath.
function sunEmblem(stone: THREE.Material, gold: THREE.Material) {
  const g = new THREE.Group()
  g.add(new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.07, 10, 64), stone))
  const leaf = new THREE.SphereGeometry(1, 12, 8)
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2
    for (const s of [-1, 1]) {
      const l = new THREE.Mesh(leaf, stone)
      l.scale.set(0.17, 0.065, 0.05)
      const rr = 1.05 + s * 0.11
      l.position.set(Math.cos(a) * rr, Math.sin(a) * rr, 0.04)
      l.rotation.z = a + Math.PI / 2 + s * 0.5
      g.add(l)
    }
  }
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.12, 48).rotateX(Math.PI / 2), gold)
  disc.position.z = 0.06
  g.add(disc)
  const ray = new THREE.Shape().moveTo(-0.07, 0).lineTo(0.07, 0).lineTo(0, 1).closePath()
  const rayGeo = new THREE.ExtrudeGeometry(ray, { depth: 0.05, bevelEnabled: false })
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2
    const m = new THREE.Mesh(rayGeo, gold)
    const len = i % 2 ? 0.28 : 0.42
    m.scale.set(1, len, 1)
    m.position.set(Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.02)
    m.rotation.z = a - Math.PI / 2
    g.add(m)
  }
  return g
}

// Antique tazza on a carved pedestal, holding a stylised flame. Returns the flame parts to animate.
function brazier(stone: THREE.Material, panel: THREE.Material, gold: THREE.Material) {
  const g = new THREE.Group()
  g.add(box(1.7, 0.3, 1.7, stone, 0, 0.15))
  g.add(box(1.5, 0.12, 1.5, stone, 0, 0.36))
  g.add(box(1.25, 1.4, 1.25, panel, 0, 1.12))
  for (const [x, z, ry] of [[0, 0.63, 0], [0, -0.63, 0], [0.63, 0, Math.PI / 2], [-0.63, 0, Math.PI / 2]] as const) {
    const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.035, 8, 32), gold)
    wreath.position.set(x, 1.12, z)
    wreath.rotation.y = ry
    g.add(wreath)
  }
  g.add(box(1.45, 0.12, 1.45, stone, 0, 1.88))
  g.add(box(1.65, 0.2, 1.65, stone, 0, 2.04))
  const bowl: Pt[] = [[0, 0], [0.42, 0], [0.4, 0.06], [0.16, 0.14], [0.13, 0.45], [0.2, 0.52], [0.68, 0.78], [0.82, 0.92], [0.8, 0.97], [0.66, 0.86], [0, 0.82]]
  const tazza = lathe(bowl, gold)
  tazza.position.y = 2.14
  g.add(tazza)

  const flames: THREE.Mesh[] = []
  const fire = [M.light(0xff4a08, 2.4), M.light(0xff9a1c, 3), M.light(0xffe08a, 3.6)]
  for (let i = 0; i < 3; i++) {
    const R = 0.4 - i * 0.11
    const H = 1.5 - i * 0.35
    const tear: Pt[] = []
    for (let k = 0; k <= 12; k++) {
      const t = k / 12 // teardrop: round belly, long licking tip
      tear.push([R * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.45)), 0.9) * (1 - 0.55 * t), t * H])
    }
    const f = lathe(tear, fire[i]!, 16)
    f.position.y = 2.94
    f.userData.phase = i * 1.7
    flames.push(f)
    g.add(f)
  }
  const light = new THREE.PointLight(0xffa64a, 6, 9, 1.6)
  light.position.y = 3.6
  g.add(light)
  return { group: g, flames, light }
}

function cypress(h: number, R: number, mat: THREE.Material, trunkMat: THREE.Material, seed: number) {
  const g = new THREE.Group()
  g.add(cyl(0.11, 0.14, 0.9, trunkMat, 0, 0.45, 0, 10))
  const pts: Pt[] = []
  for (let i = 0; i <= 16; i++) {
    const t = i / 16
    const swell = Math.min(1, t / 0.12) * Math.pow(1 - t, 0.65)
    pts.push([R * swell * (1 + 0.07 * Math.sin(t * 37 + seed)), 0.6 + t * h])
  }
  pts[pts.length - 1]![0] = 0
  const crown = lathe(pts, mat, 14)
  crown.rotation.y = seed
  g.add(crown)
  return g
}

// Weathered column stump with a jagged break, standing on its base.
function brokenColumn(h: number, r: number, stone: THREE.Material, shaftMat: THREE.Material, seed: number) {
  const g = new THREE.Group()
  g.add(box(r * 2.7, r * 0.4, r * 2.7, stone, 0, r * 0.2))
  g.add(cyl(r * 1.15, r * 1.25, r * 0.4, stone, 0, r * 0.6))
  const geo = new THREE.CylinderGeometry(r * 0.95, r, h, 40, 1)
  const p = geo.attributes.position!
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) < h / 2 - 1e-4) continue
    const a = Math.atan2(p.getZ(i), p.getX(i))
    const sector = Math.floor(((a + Math.PI) / (2 * Math.PI)) * 9)
    p.setY(i, h / 2 - 0.45 * hash(sector, 0, seed) - (p.getX(i) === 0 && p.getZ(i) === 0 ? 0.2 : 0))
  }
  geo.computeVertexNormals()
  const shaft = new THREE.Mesh(geo, shaftMat)
  shaft.position.y = r * 0.8 + h / 2
  g.add(shaft)
  return g
}

// Low ruined wall: a row of blocks of uneven height with a few missing.
function ruinWall(len: number, mat: THREE.Material, seed: number) {
  const g = new THREE.Group()
  const n = Math.round(len / 1.1)
  for (let i = 0; i < n; i++) {
    const k = hash(i, 1, seed)
    if (k < 0.12) continue
    const hh = 0.35 + 0.75 * hash(i, 2, seed)
    g.add(box(1.06, hh, 0.7, mat, (i - (n - 1) / 2) * 1.1, hh / 2, (k - 0.5) * 0.08))
  }
  return g
}

// ---------- the scene ----------

export function buildTempleScene(scene: THREE.Scene) {
  const T = TEMPLE
  const { CZ, COL_H, COL_R, TOP, FRONT, STAIR_BASE, WALL } = T

  const ivory = weathered(M.marble(0xf2ecdf, 0xb3a894, 2))
  const fluted = weathered(flutedMarble())
  ;(fluted as THREE.MeshStandardMaterial).map = (ivory as THREE.MeshStandardMaterial).map
  const lime = ashlar(0xdcc7a0)
  const pale = ashlar(0xe6d8bb)
  const gold = M.metal(0xd4af37, 0.3)
  const bronze = M.metal(0xa47c3c, 0.38)
  const darkWood = M.wood(0x3a2414)

  // Sky, fog, light.
  const { sky, uniforms } = buildSky()
  scene.add(sky)
  scene.background = new THREE.Color(SKY.horizon)
  scene.fog = new THREE.Fog(SKY.horizon, 90, 280)
  scene.environmentIntensity = LIGHTING.env.exterior * 0.45
  scene.add(new THREE.HemisphereLight(0x87ceeb, 0xd4b483, 0.55))
  const sun = new THREE.DirectionalLight(0xfff0d4, 3.2)
  sun.position.copy(SUN_DIR).multiplyScalar(60).add(new THREE.Vector3(0, 0, -12))
  sun.target.position.set(0, 0, -12)
  sun.castShadow = true
  sun.shadow.mapSize.set(4096, 4096)
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 140 })
  sun.shadow.bias = -0.0003
  sun.shadow.normalBias = 0.02
  scene.add(sun, sun.target)

  // Ground and forecourt.
  const ground = new THREE.Mesh(worldUV(new THREE.PlaneGeometry(600, 600).rotateX(-Math.PI / 2), 4), M.stone(0xc9b083))
  ground.position.y = -0.03
  ground.userData.noCast = true
  scene.add(ground)
  const plaza = paving(0xe4d6b8)
  const parvisDepth = 22 - STAIR_BASE
  const parvis = new THREE.Mesh(worldUV(new THREE.BoxGeometry(34, 0.1, parvisDepth), 6), plaza)
  parvis.position.set(0, -0.05, STAIR_BASE + parvisDepth / 2)
  parvis.userData.noCast = true
  scene.add(parvis)
  for (const s of [-1, 1]) scene.add(box(0.5, 0.16, parvisDepth, lime, s * 17.25, 0.02, STAIR_BASE + parvisDepth / 2))
  scene.add(box(35, 0.16, 0.5, lime, 0, 0.02, 22.25))

  // Podium with base and crown mouldings.
  const podD = FRONT - (CZ - 8.2)
  const podZ = (FRONT + CZ - 8.2) / 2
  scene.add(box(27.2, TOP, podD, lime, 0, TOP / 2, podZ))
  scene.add(box(27.6, 0.3, podD + 0.4, pale, 0, 0.15, podZ - 0.2))
  scene.add(box(27.6, 0.2, podD + 0.2, ivory, 0, TOP - 0.1, podZ - 0.1))

  // Monumental stair between two cheek walls.
  for (let i = 0; i < T.STEPS; i++) {
    const h = (i + 1) * T.RISE
    const d = (T.STEPS - i) * T.TREAD
    scene.add(box(25, h, d, ivory, 0, h / 2, FRONT + d / 2))
  }
  const run = T.STEPS * T.TREAD
  const cheek = new THREE.Shape()
    .moveTo(-1, 0)
    .lineTo(run + 0.3, 0)
    .lineTo(run + 0.3, 0.55)
    .lineTo(0.3, TOP + 0.55)
    .lineTo(-1, TOP + 0.55)
    .closePath()
  for (const s of [-1, 1]) {
    const geo = new THREE.ExtrudeGeometry(cheek, { depth: 1.1, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2 })
    geo.rotateY(-Math.PI / 2).translate(s * 12.5 + (s > 0 ? 1.1 : 0), 0, FRONT)
    scene.add(new THREE.Mesh(worldUV(geo, 4), pale))
  }

  // Two carved pedestals with flaming tazze at the foot of the stair.
  const braziers = [-1, 1].map((s) => {
    const b = brazier(ivory, pale, gold)
    b.group.position.set(s * 13.05, 0, STAIR_BASE + 1.1)
    scene.add(b.group)
    return b
  })

  // Peristyle: 8 columns across the front with a wider central bay, 4 more down each side, 8 at the back.
  const colTemplate = templeColumn(COL_H, COL_R, ivory, fluted)
  const xs = [2.2, 5.3, 8.4, 11.5].flatMap((x) => [-x, x])
  const colAt = (x: number, z: number) => {
    const c = colTemplate.clone()
    c.position.set(x, TOP, z)
    scene.add(c)
  }
  for (const x of xs) {
    colAt(x, CZ + 6.4)
    colAt(x, CZ - 6.4)
  }
  for (const s of [-1, 1]) for (let i = 1; i <= 4; i++) colAt(s * 11.5, CZ + 6.4 - i * 2.56)

  // Cella in cut stone, with marble antae framing the porch.
  const cellaD = WALL - (CZ - 5)
  scene.add(box(15.6, COL_H, cellaD, lime, 0, TOP + COL_H / 2, WALL - cellaD / 2))
  for (const s of [-1, 1]) scene.add(box(1.1, COL_H, 1.1, ivory, s * 7.8, TOP + COL_H / 2, WALL - 0.45))

  // Entablature: three-fascia architrave, frieze with triglyphs and the inscription, meander band, dentils, cornice.
  const E = TOP + COL_H
  for (let i = 0; i < 3; i++) scene.add(box(24.8 + 0.12 * i, 0.3, 14.6 + 0.12 * i, ivory, 0, E + 0.15 + 0.3 * i, CZ))
  scene.add(box(25.2, 0.12, 15.2, ivory, 0, E + 0.96, CZ))
  scene.add(box(24.6, 1.3, 14.6, pale, 0, E + 1.67, CZ))
  const fz = CZ + 7.3
  const glyph = new THREE.Group()
  for (const x of [-0.25, 0, 0.25]) glyph.add(box(0.17, 1.3, 0.14, ivory, x, 0, 0))
  glyph.add(box(0.72, 0.12, 0.16, ivory, 0, 0.59, 0))
  const rosette = new THREE.Group()
  rosette.add(cyl(0.32, 0.34, 0.06, ivory, 0, 0, 0, 32).rotateX(Math.PI / 2))
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    const petal = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), ivory)
    petal.scale.set(0.13, 0.06, 0.05)
    petal.position.set(Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0.05)
    petal.rotation.z = a
    rosette.add(petal)
  }
  const boss = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), gold)
  boss.position.z = 0.07
  rosette.add(boss)
  for (const s of [-1, 1]) {
    for (const x of [8.3, 10.12, 11.95]) {
      const g = glyph.clone()
      g.position.set(s * x, E + 1.67, fz + 0.07)
      scene.add(g)
    }
    for (const x of [9.21, 11.03]) {
      const r = rosette.clone()
      r.position.set(s * x, E + 1.67, fz + 0.03)
      scene.add(r)
    }
    scene.add(box(0.1, 1.06, 0.06, ivory, s * 7.45, E + 1.67, fz + 0.03)) // inscription panel frame
  }
  for (const y of [E + 1.16, E + 2.18]) scene.add(box(15, 0.08, 0.06, ivory, 0, y, fz + 0.03))
  const name = sign('N E X U S M U S E U M', 13.4, 0.92, { fg: '#a87a1e', metal: true, shadow: true })
  name.position.set(0, E + 1.67, fz + 0.02)
  scene.add(name)

  scene.add(box(25.0, 0.28, 15.0, ivory, 0, E + 2.46, CZ))
  const band = meanderBand(25.0, 0.28)
  band.position.set(0, E + 2.46, CZ + 7.505)
  scene.add(band)
  scene.add(box(25.2, 0.22, 15.2, ivory, 0, E + 2.71, CZ))
  const dentilGeo = worldUV(new THREE.BoxGeometry(0.16, 0.2, 0.2), 1)
  const dentilXs = Math.floor(25.4 / 0.3)
  const dentilZs = Math.floor(15.4 / 0.3)
  const dentils = new THREE.InstancedMesh(dentilGeo, ivory, dentilXs * 2 + dentilZs * 2)
  const mtx = new THREE.Matrix4()
  let di = 0
  for (let i = 0; i < dentilXs; i++) {
    const x = -12.6 + i * 0.3 + 0.15
    for (const z of [CZ + 7.7, CZ - 7.7]) dentils.setMatrixAt(di++, mtx.makeTranslation(x, E + 2.71, z))
  }
  for (let i = 0; i < dentilZs; i++) {
    const z = CZ - 7.6 + i * 0.3 + 0.15
    for (const x of [-12.7, 12.7]) dentils.setMatrixAt(di++, mtx.makeRotationY(Math.PI / 2).setPosition(x, E + 2.71, z))
  }
  scene.add(dentils)
  scene.add(box(26.2, 0.46, 16.2, ivory, 0, E + 3.05, CZ))
  scene.add(box(26.4, 0.12, 16.4, pale, 0, E + 3.34, CZ))

  // Pediment: recessed tympanum framed by projecting raking cornices that form the roof.
  const P = E + 3.4
  const PH = 3.6
  const tymp = pediment(26.2, PH, 14.7, pale)
  tymp.position.set(0, P, CZ - 0.15)
  scene.add(tymp)
  const half = 13.1
  const ang = Math.atan2(PH, half)
  const slabLen = Math.hypot(half, PH) + 0.5
  for (const s of [-1, 1]) {
    const slab = new THREE.Group()
    slab.add(box(slabLen, 0.5, 16.6, ivory, (s * slabLen) / 2, 0.25, 0))
    slab.add(box(slabLen, 0.12, 16.9, pale, (s * slabLen) / 2, 0.56, 0)) // crowning moulding
    slab.position.set(0, P + PH, CZ)
    slab.rotation.z = -s * ang
    scene.add(slab)
  }
  const emblem = sunEmblem(ivory, gold)
  emblem.position.set(0, P + 1.3, CZ + 7.2)
  scene.add(emblem)
  const apex = palmette(1.5, ivory, gold)
  apex.position.set(0, P + PH + 0.45, CZ + 7.6)
  scene.add(apex)
  for (const s of [-1, 1]) {
    const corner = palmette(1.05, ivory, gold)
    corner.position.set(s * 12.7, P + 0.1, CZ + 7.6)
    scene.add(corner)
  }

  // Monumental double door: dark wood leaves with gilt-bronze coffers in a marble frame.
  const DW = 3.6
  const DH = 6.2
  const frame = new THREE.Group()
  for (const s of [-1, 1]) frame.add(box(0.55, DH, 0.4, ivory, s * (DW / 2 + 0.275), TOP + DH / 2, WALL + 0.2))
  frame.add(box(DW + 1.1, 0.6, 0.45, ivory, 0, TOP + DH + 0.3, WALL + 0.22))
  frame.add(box(DW + 1.7, 0.22, 0.62, ivory, 0, TOP + DH + 0.71, WALL + 0.3))
  for (const s of [-1, 1]) frame.add(box(0.28, 0.5, 0.5, ivory, s * (DW / 2 + 0.55), TOP + DH + 0.35, WALL + 0.35)) // consoles
  frame.add(box(DW + 0.8, 0.12, 0.9, ivory, 0, TOP + 0.06, WALL + 0.45))

  const glowMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffc870, emissiveIntensity: 0.6 })
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(DW, DH), glowMat)
  glow.position.set(0, TOP + DH / 2, WALL + 0.01)
  glow.userData.noCast = true

  const leaf = new THREE.Group()
  const LW = DW / 2 - 0.05
  const LH = DH - 0.08
  leaf.add(box(LW, LH, 0.14, darkWood))
  const bar = (w: number, h: number, x: number, y: number, z = 0.09) => leaf.add(box(w, h, 0.05, bronze, x, y, z))
  bar(LW, 0.1, 0, LH / 2 - 0.05)
  bar(LW, 0.1, 0, -LH / 2 + 0.05)
  bar(0.1, LH, -LW / 2 + 0.05, 0)
  bar(0.1, LH, LW / 2 - 0.05, 0)
  const ph = (LH - 0.18 * 5) / 4
  const pw = LW - 0.36
  const stud = new THREE.SphereGeometry(0.12, 16, 10)
  for (let i = 0; i < 4; i++) {
    const y = -LH / 2 + 0.18 + ph / 2 + i * (ph + 0.18)
    bar(pw, 0.06, 0, y + ph / 2, 0.1)
    bar(pw, 0.06, 0, y - ph / 2, 0.1)
    bar(0.06, ph, -pw / 2, y, 0.1)
    bar(0.06, ph, pw / 2, y, 0.1)
    const s = new THREE.Mesh(stud, gold)
    s.scale.z = 0.5
    s.position.set(0, y, 0.1)
    leaf.add(s)
  }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.03, 10, 32), gold)
  ring.position.set(-LW / 2 + 0.4, -0.35, 0.14)
  leaf.add(ring)
  const mount = cyl(0.09, 0.09, 0.05, gold, -LW / 2 + 0.4, -0.15, 0.1, 20)
  mount.rotation.x = Math.PI / 2
  leaf.add(mount)
  const door = new THREE.Group()
  for (const s of [-1, 1]) {
    const l = leaf.clone()
    l.scale.x = s
    l.position.set(s * (LW / 2 + 0.025), TOP + LH / 2 + 0.04, WALL + 0.06)
    door.add(l)
  }
  door.add(frame, glow)
  door.userData.pick = 'door'
  scene.add(door)

  const halo = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 10),
    new THREE.MeshBasicMaterial({ map: glowTex(), color: 0xffc870, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false }),
  )
  halo.position.set(0, TOP + DH / 2, WALL + 0.5)
  halo.userData.noCast = true
  scene.add(halo)
  const doorLight = new THREE.PointLight(0xffd29a, 2, 14, 1.5)
  doorLight.position.set(0, TOP + 3.5, WALL + 2.5)
  scene.add(doorLight)

  // Surroundings: cypress rows, broken columns, ruined walls.
  const leaves = new THREE.MeshStandardMaterial({
    map: pixelTex('cypress', 256, (u, v) => {
      const k = 0.55 + 0.6 * fbm(u, v, 16, 91)
      return [46 * k, 72 * k, 42 * k]
    }),
    roughness: 0.95,
  })
  leaves.bumpMap = leaves.map
  leaves.bumpScale = 4
  const bark = M.matte(0x5a4632, 0.9)
  const cypressAt: [number, number][] = [[18.5, -20], [19.5, -14], [18.8, -8], [20.5, -2], [19.2, 4], [22, 10], [24, -10]]
  cypressAt.forEach(([x, z], i) => {
    for (const s of [-1, 1]) {
      const seed = i * 2 + (s > 0 ? 1 : 0)
      const c = cypress(7 + 3 * hash(seed, 3, 5), 0.95 + 0.3 * hash(seed, 4, 5), leaves, bark, seed)
      c.position.set(s * (x + hash(seed, 6, 5) * 0.6), 0, z)
      scene.add(c)
    }
  })
  for (const [x, z, h, seed] of [[-15.6, -1.5, 3.2, 1], [15.9, -0.5, 2.1, 2], [-16.2, 7, 1.4, 3], [15.4, 8.5, 3.6, 4]] as const) {
    const c = brokenColumn(h, 0.55, pale, fluted, seed)
    c.position.set(x, 0, z)
    c.rotation.y = seed
    scene.add(c)
  }
  for (const [x, z, ry] of [[-15.2, 3.2, 1.2], [16.3, 4, -0.6]] as const) {
    const drum = cyl(0.55, 0.55, 1.2, fluted, x, 0.55, z, 40)
    drum.rotation.set(Math.PI / 2, 0, ry)
    scene.add(drum)
  }
  for (const [x, z, len, ry, seed] of [[-18.6, 14, 9, Math.PI / 2, 1], [18.6, 13, 8, Math.PI / 2, 2], [-23, -5, 10, Math.PI / 2, 3], [23.5, 2, 7, Math.PI / 2, 4]] as const) {
    const w = ruinWall(len, lime, seed)
    w.position.set(x, 0, z)
    w.rotation.y = ry
    scene.add(w)
  }

  // Golden dust motes floating in the sunlight.
  const N = 420
  const seedPos = new Float32Array(N * 3)
  for (let i = 0; i < N; i++) seedPos.set([(hash(i, 1, 9) - 0.5) * 30, 0.3 + hash(i, 2, 9) * 13, -14 + hash(i, 3, 9) * 26], i * 3)
  const dustGeo = new THREE.BufferGeometry()
  dustGeo.setAttribute('position', new THREE.BufferAttribute(seedPos.slice(), 3))
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({ map: glowTex(), color: 0xffdf9a, size: 0.07, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false }),
  )
  dust.frustumCulled = false
  scene.add(dust)

  return {
    door,
    // glow: 0 idle → 1 hovered/entering, already smoothed by the caller.
    update(t: number, glow: number, camera: THREE.Camera) {
      sky.position.copy(camera.position)
      uniforms.uTime!.value = t
      glowMat.emissiveIntensity = 0.6 + 2.2 * glow
      ;(halo.material as THREE.MeshBasicMaterial).opacity = 0.1 + 0.5 * glow
      doorLight.intensity = 2 + 28 * glow
      for (const b of braziers) {
        b.flames.forEach((f, i) => {
          const ph = f.userData.phase as number
          f.scale.set(1 + 0.08 * Math.sin(t * 7 + ph), 1 + 0.18 * Math.sin(t * 5.3 + ph) + 0.08 * Math.sin(t * 13 + i), 1 + 0.08 * Math.cos(t * 6 + ph))
          f.rotation.y = t * (0.6 + i * 0.3)
        })
        b.light.intensity = 6 + 1.5 * Math.sin(t * 9) + Math.sin(t * 23)
      }
      const p = dustGeo.attributes.position!
      for (let i = 0; i < N; i++) {
        const k = i * 3
        p.setXYZ(
          i,
          seedPos[k]! + Math.sin(t * 0.15 + i) * 0.6,
          0.3 + ((seedPos[k + 1]! - 0.3 + t * 0.08 * (0.5 + hash(i, 4, 9))) % 13),
          seedPos[k + 2]! + Math.cos(t * 0.12 + i * 0.7) * 0.6,
        )
      }
      p.needsUpdate = true
    },
  }
}
