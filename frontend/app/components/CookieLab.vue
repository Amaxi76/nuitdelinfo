<script setup lang="ts">
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Room } from '~/data/rooms'
import { cookies, cookieModel, cookieWalls, type LabCookie } from '~/data/cookies'
import { assets } from '~/data/assets'
import { box, cyl, hallShell, sign } from '~/museum/architecture'
import { loadAsset } from '~/museum/assets'
import { LIGHTING } from '~/museum/lighting'
import { M, drawnTex } from '~/museum/materials'
import { buildModel, cookieMesh, type Model } from '~/museum/models'
import { navArrows } from '~/museum/navArrows'
import { wallFrame } from '~/museum/scenography'

// Salle 4: a square cookie factory / digital lab. Same navigation as MuseumRoom: views clockwise from above,
// 0 left wall, 1 front wall, 2 right wall, 3 the exit portal behind the entry point. No sound, on purpose.
// Each cookie levitates in an alien beam; a click flips it 180° (and brings it closer) to read its back.
const props = defineProps<{ room: Room }>()
const emit = defineEmits<{ exit: [] }>()

const ROOM = 13 // square room side, metres
const H = 6.5
const EYE = 1.6
const HOME = 4.6 // distance from the centre to each cookie stand
const NEAR = 2.3 // distance of a flipped cookie, close enough to read its back
const DOOR = 3
const view = ref(1)
const title = (v: number) => (v === DOOR ? 'Portail de sortie' : cookieWalls[v]!)
const leftView = computed(() => (view.value + 3) % 4)
const rightView = computed(() => (view.value + 1) % 4)

const hovered = shallowRef<LabCookie | 'exit' | null>(null)
const flipped = shallowRef<LabCookie | null>(null)
const mouse = reactive({ x: 0, y: 0 })
const host = ref<HTMLDivElement>()

let targetYaw = 0
let disposed = false
let leaving = -1 // time since the portal was entered; −1 = not leaving
onBeforeUnmount(() => {
  disposed = true
})
function turn(dir: -1 | 1) {
  view.value = (view.value + dir + 4) % 4
  targetYaw -= dir * (Math.PI / 2) // turning right = clockwise = negative yaw
  hovered.value = null
  flipped.value = null
}
function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') flipped.value = null
  else if (e.key === 'ArrowLeft') turn(-1)
  else if (e.key === 'ArrowRight') turn(1)
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
const leave = () => leaving === -1 && (leaving = 0)

// ——— Textures (canvas, drawn once) ———
let seed = 7
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647

// Beige dough wall dotted with chocolate chips; drawn 3×3 so chips crossing an edge tile seamlessly.
const wallTex = () =>
  drawnTex('labWall', 512, (g, s) => {
    g.fillStyle = '#e3c9a0'
    g.fillRect(0, 0, s, s)
    for (let i = 0; i < 3000; i++) {
      g.fillStyle = `rgba(150,95,45,${0.04 + rnd() * 0.08})`
      g.fillRect(rnd() * s, rnd() * s, 2 + rnd() * 3, 2 + rnd() * 3)
    }
    for (let i = 0; i < 26; i++) {
      const x = rnd() * s
      const y = rnd() * s
      const r = 7 + rnd() * 9
      const a = rnd() * Math.PI
      for (const dx of [-s, 0, s])
        for (const dy of [-s, 0, s]) {
          const gr = g.createRadialGradient(x + dx - r * 0.3, y + dy - r * 0.3, 1, x + dx, y + dy, r)
          gr.addColorStop(0, '#6b3a1c')
          gr.addColorStop(1, '#2e160a')
          g.fillStyle = gr
          g.beginPath()
          g.ellipse(x + dx, y + dy, r, r * 0.75, a, 0, Math.PI * 2)
          g.fill()
        }
    }
  })
// Glazed chocolate / caramel checkerboard with chips on the caramel tiles.
const floorTex = () =>
  drawnTex('labFloor', 512, (g, s) => {
    const n = 2
    const t = s / n
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        g.fillStyle = (i + j) % 2 ? '#4a2a17' : '#c48a4a'
        g.fillRect(i * t, j * t, t, t)
        if ((i + j) % 2 === 0)
          for (let k = 0; k < 7; k++) {
            g.fillStyle = '#3a1d0d'
            g.beginPath()
            g.ellipse(i * t + 20 + rnd() * (t - 40), j * t + 20 + rnd() * (t - 40), 6 + rnd() * 6, 5 + rnd() * 4, rnd() * 3, 0, Math.PI * 2)
            g.fill()
          }
      }
    g.strokeStyle = '#2a170b'
    g.lineWidth = 4
    for (let i = 0; i <= n; i++) {
      g.strokeRect(i * t, -4, 0, s + 8)
      g.strokeRect(-4, i * t, s + 8, 0)
    }
  })

// Text broken into lines that fit width(y) at each line's height.
function layout(g: CanvasRenderingContext2D, text: string, y0: number, lh: number, width: (y: number) => number) {
  const lines: { text: string; y: number }[] = []
  let line = ''
  let y = y0
  for (const w of text.split(' ')) {
    const test = line ? `${line} ${w}` : w
    if (line && g.measureText(test).width > width(y)) {
      lines.push({ text: line, y })
      line = w
      y += lh
    } else line = test
  }
  if (line) lines.push({ text: line, y })
  return { lines, end: y + lh }
}

// Round parchment plate for the back of a cookie: title and description, largest font that fits the circle.
const cardTex = (c: LabCookie) =>
  drawnTex(`labCard:${c.id}`, 1024, (g, s) => {
    const R = s / 2
    const disc = (r: number, fill: string | CanvasGradient) => {
      g.fillStyle = fill
      g.beginPath()
      g.arc(R, R, r, 0, Math.PI * 2)
      g.fill()
    }
    disc(R, '#3b2012')
    const gr = g.createRadialGradient(R, R * 0.8, R * 0.1, R, R, R)
    gr.addColorStop(0, '#fbf0d9')
    gr.addColorStop(1, '#e4c595')
    disc(R * 0.95, gr)
    g.strokeStyle = '#c8873a'
    g.lineWidth = 6
    g.beginPath()
    g.arc(R, R, R * 0.9, 0, Math.PI * 2)
    g.stroke()
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    const ri = R * 0.84
    const width = (y: number) => 2 * Math.sqrt(Math.max(0, ri * ri - (y - R) ** 2 - 40 ** 2)) * 0.95
    for (let size = 44; size >= 14; size -= 1) {
      const top = R - ri * 0.86
      g.font = `700 ${size * 1.35}px Georgia, 'Times New Roman', serif`
      const head = layout(g, c.name, top + size, size * 1.5, width)
      g.font = `${size}px Georgia, 'Times New Roman', serif`
      const body = layout(g, c.description, head.end + size * 0.6, size * 1.28, width)
      if (body.end - size * 1.28 > R + ri * 0.86 && size > 14) continue
      const shift = (R + ri * 0.86 - (body.end - size * 1.28)) / 2 // centre the block vertically
      g.fillStyle = '#5a2a10'
      g.font = `700 ${size * 1.35}px Georgia, 'Times New Roman', serif`
      for (const l of head.lines) g.fillText(l.text, R, l.y + shift)
      g.fillStyle = '#c8873a'
      g.fillRect(R - 60, head.end - size * 0.55 + shift, 120, 3)
      g.fillStyle = '#3b2414'
      g.font = `${size}px Georgia, 'Times New Roman', serif`
      for (const l of body.lines) g.fillText(l.text, R, l.y + shift)
      break
    }
  })

// Floating "computer cookie" window: title bar, monospace lines, optional buttons.
function panelTex(head: string, lines: string[], buttons: string[] = []) {
  const c = document.createElement('canvas')
  c.width = 640
  c.height = 400
  const g = c.getContext('2d')!
  g.fillStyle = 'rgba(20,12,30,0.92)'
  g.fillRect(0, 0, 640, 400)
  g.fillStyle = '#3b2a55'
  g.fillRect(0, 0, 640, 46)
  for (const [i, col] of ['#ff6b6b', '#ffd36b', '#6bff9c'].entries()) {
    g.fillStyle = col
    g.beginPath()
    g.arc(26 + i * 26, 23, 8, 0, Math.PI * 2)
    g.fill()
  }
  g.font = '600 24px ui-monospace, Menlo, monospace'
  g.fillStyle = '#e8dcff'
  g.fillText(head, 110, 31)
  g.font = '24px ui-monospace, Menlo, monospace'
  lines.forEach((l, i) => {
    g.fillStyle = l.startsWith('//') ? '#8f86a8' : i % 2 ? '#7dffb0' : '#f2c27a'
    g.fillText(l, 24, 92 + i * 40)
  })
  buttons.forEach((b, i) => {
    const x = 24 + i * 300
    g.fillStyle = i ? '#4a3a66' : '#c8873a'
    g.fillRect(x, 320, 280, 52)
    g.fillStyle = '#fff'
    g.font = '600 22px system-ui, sans-serif'
    g.fillText(b, x + 18, 354)
  })
  g.strokeStyle = '#a45bff'
  g.lineWidth = 3
  g.strokeRect(1.5, 1.5, 637, 397)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

// ——— Shaders ———
const NOISE = /* glsl */ `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * noise(p); p *= 2.0; a *= 0.5; } return s; }`

// Swirling purple/magenta portal surface with wavy streaks.
const portalShader = (time: THREE.IUniform) =>
  new THREE.ShaderMaterial({
    uniforms: { time },
    vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float time; varying vec2 vUv; ${NOISE}
      void main() {
        vec2 p = (vUv - 0.5) * vec2(1.0, 1.55);
        float r = length(p);
        float sw = atan(p.y, p.x) + 4.0 * r - time * 0.9;
        float n = fbm(vec2(cos(sw), sin(sw)) * r * 4.0 + vec2(0.0, time * 0.3));
        float n2 = fbm(p * 5.0 + vec2(time * 0.2, -time * 0.45) + n * 2.5);
        float waves = 0.5 + 0.5 * sin(p.y * 38.0 + n2 * 7.0 - time * 3.0);
        vec3 col = mix(vec3(0.07, 0.0, 0.18), vec3(0.5, 0.02, 0.7), smoothstep(0.3, 0.75, n2));
        col = mix(col, vec3(1.3, 0.25, 1.7), pow(n * waves, 3.0) * 0.9); // kept saturated: AgX washes out bright pastels
        col *= 0.75 + 0.5 * smoothstep(0.9, 0.0, r);
        gl_FragColor = vec4(col, 1.0);
      }`,
  })

// Vertical alien beam: green ↔ violet, brightest at the silhouette and at the bottom, scrolling upwards.
const beamShader = (time: THREE.IUniform, boost: THREE.IUniform) =>
  new THREE.ShaderMaterial({
    uniforms: { time, boost, c1: { value: new THREE.Color(0x5dff8a) }, c2: { value: new THREE.Color(0xa45bff) } },
    vertexShader: /* glsl */ `
      varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main() { vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `
      uniform float time, boost; uniform vec3 c1, c2; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main() {
        float fade = smoothstep(0.0, 0.05, vUv.y) * (1.0 - smoothstep(0.25, 1.0, vUv.y));
        float bands = 0.65 + 0.35 * sin(vUv.y * 28.0 - time * 3.5) * sin(vUv.x * 50.27 + time);
        float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.6);
        vec3 col = mix(c1, c2, 0.5 + 0.5 * sin(vUv.y * 5.0 - time * 0.8));
        float a = fade * (0.18 + 0.82 * rim) * bands * (0.45 + 0.45 * boost);
        gl_FragColor = vec4(col * a, a);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  })

// Glowing motes drifting along `drift` over their life, then respawning.
function motes(n: number, spread: (i: number) => [number, number, number], drift: THREE.Vector3, color: number, size: number, time: THREE.IUniform, speed = 0.15) {
  const pos = new Float32Array(n * 3)
  const phase = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    pos.set(spread(i), i * 3)
    phase[i] = rnd()
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  geo.setAttribute('phase', new THREE.BufferAttribute(phase, 1))
  const pts = new THREE.Points(
    geo,
    new THREE.ShaderMaterial({
      uniforms: { time, drift: { value: drift }, color: { value: new THREE.Color(color) }, size: { value: size }, speed: { value: speed } },
      vertexShader: /* glsl */ `
        uniform float time, size, speed; uniform vec3 drift; attribute float phase; varying float vA;
        void main() {
          float life = fract(phase + time * speed);
          vec3 p = position + drift * life + vec3(sin(time * 1.3 + phase * 20.0), 0.0, cos(time * 1.1 + phase * 17.0)) * 0.06;
          vA = sin(life * 3.14159);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = size * vA * (300.0 / -mv.z);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 color; varying float vA;
        void main() { float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; float k = 1.0 - d * 2.0; gl_FragColor = vec4(color * k * 1.8 * vA, k * vA); }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  )
  pts.frustumCulled = false // the drift happens in the shader, outside the static bounds
  return pts
}

function gearGeo(r: number, teeth: number) {
  const s = new THREE.Shape()
  for (let i = 0; i <= teeth * 4; i++) {
    const a = (i / (teeth * 4)) * Math.PI * 2
    const rr = i % 4 < 2 ? r : r * 0.82
    if (i) s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr)
    else s.moveTo(rr, 0)
  }
  s.holes.push(new THREE.Path().absarc(0, 0, r * 0.22, 0, Math.PI * 2, true))
  return new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false })
}

useScene(host, ({ scene, camera, canvas }) => {
  const th = props.room.theme
  scene.background = new THREE.Color(0x1a0f08)
  scene.environmentIntensity = LIGHTING.env.room
  camera.position.set(0, EYE, 3.5) // walks in from the portal on arrival
  const time = { value: 0 } // shared by every animated shader

  const copper = M.metal(0xb87333, 0.3)
  const brass = M.metal(0xb08d57, 0.35)
  const chocolate = M.matte(0x3a1f10, 0.45)
  const caramel = new THREE.MeshPhysicalMaterial({ color: 0xc47a2c, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1 })
  const cream = M.ceramic(0xfff1dc)
  const steel = M.brushed(0xc9c2b8)

  // In the frame of wall w (+z facing the room centre): `side` metres right of its centre, `inset` metres from it.
  const onWall = <T extends THREE.Object3D>(o: T, w: number, side: number, y: number, inset: number) => {
    const { yaw, fwd, right } = wallFrame(w)
    o.position.copy(fwd).multiplyScalar(ROOM / 2 - inset).addScaledVector(right, side).setY(y)
    o.rotation.y = yaw
    scene.add(o)
    return o
  }
  const pipe = (a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material = copper) => {
    const d = b.clone().sub(a)
    const p = cyl(r, r, d.length(), m, 0, 0, 0, 16)
    p.position.copy(a).add(b).multiplyScalar(0.5)
    p.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())
    scene.add(p, new THREE.Mesh(new THREE.SphereGeometry(r * 1.35, 16, 12), m).translateX(b.x).translateY(b.y).translateZ(b.z))
  }

  // ——— Shell: chip-studded walls, chocolate/caramel floor, cocoa ceiling ———
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex(), roughness: 0.3 })
  scene.add(hallShell(ROOM, H, ROOM, new THREE.MeshStandardMaterial({ map: wallTex(), roughness: 0.8, bumpMap: wallTex(), bumpScale: 1.5 }), floorMat, M.plaster(0x3b2416)))

  // Caramel drips under the cornice: one merged geometry, reused on the 4 walls.
  const drips = mergeGeometries(
    Array.from({ length: 30 }, (_, i) => {
      const len = 0.12 + rnd() * 0.35
      return new THREE.SphereGeometry(0.07, 12, 8).scale(1, len / 0.14, 0.6).translate(-ROOM / 2 + 0.3 + i * ((ROOM - 0.6) / 29) + (rnd() - 0.5) * 0.2, -len / 2, 0)
    }),
  )
  const binary = [
    '01100011 01101111 01101111 01101011 01101001 01100101 · document.cookie = "pépites=chocolat" · 01100011 01101111 01101111 01101011',
    'Set-Cookie: gourmandise=max; Secure; HttpOnly · 01110000 01100101 01110000 01101001 01110100 01100101 · Set-Cookie: miettes=0',
    '// TODO : ne pas manger la prod · 01100011 01110010 01101111 01110001 01110101 01100101 01110010 · localStorage.setItem("faim", true)',
    'Accepter les cookies ? [OUI] [OUI MAIS EN MAJUSCULES] · 01100110 01100001 01101001 01101101 · navigator.cookieEnabled === true',
  ]
  for (let w = 0; w < 4; w++) {
    onWall(box(ROOM, 1.0, 0.1, chocolate), w, 0, 0.5, 0.05) // wainscot
    onWall(box(ROOM, 0.07, 0.18, caramel), w, 0, 1.03, 0.09) // rail
    onWall(box(ROOM, 0.32, 0.08, caramel), w, 0, H - 0.16, 0.04) // caramel cornice
    onWall(new THREE.Mesh(drips, caramel), w, 0, H - 0.3, 0.06)
    const code = sign(binary[w]!, ROOM - 1.2, 0.2, { fg: '#7dffb0', glow: 0.5, font: `500 SIZEpx ui-monospace, Menlo, monospace` })
    onWall(code, w, 0, w === DOOR ? H - 0.78 : H - 1.25, 0.02) // above the portal sign on the door wall
    // Big copper main along every wall under the ceiling; the corners meet on a sphere joint.
    const main = cyl(0.08, 0.08, ROOM - 0.5, copper, 0, 0, 0, 16)
    main.rotation.z = Math.PI / 2
    onWall(main, w, 0, H - 0.6, 0.25)
    scene.add(new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), copper).translateX((w < 2 ? -1 : 1) * (ROOM / 2 - 0.25)).translateY(H - 0.6).translateZ((w % 3 ? -1 : 1) * (ROOM / 2 - 0.25)))
  }

  // Thin pipes with valve wheels and pressure gauges on the three exhibit walls.
  const gaugeTex = drawnTex('labGauge', 256, (g, s) => {
    g.fillStyle = '#f6ecd8'
    g.beginPath()
    g.arc(s / 2, s / 2, s / 2, 0, Math.PI * 2)
    g.fill()
    g.strokeStyle = '#3b2012'
    g.lineWidth = 6
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5
      g.beginPath()
      g.moveTo(s / 2 + Math.cos(a) * s * 0.34, s / 2 + Math.sin(a) * s * 0.34)
      g.lineTo(s / 2 + Math.cos(a) * s * 0.44, s / 2 + Math.sin(a) * s * 0.44)
      g.stroke()
    }
    g.strokeStyle = '#c0392b'
    g.beginPath()
    g.moveTo(s / 2, s / 2)
    g.lineTo(s / 2 + s * 0.3, s / 2 - s * 0.22) // needle in the red: maximum gourmandise
    g.stroke()
    g.fillStyle = '#3b2012'
    g.font = '600 30px system-ui'
    g.textAlign = 'center'
    g.fillText('CHOCO', s / 2, s * 0.78)
  })
  const gears: { mesh: THREE.Mesh; speed: number }[] = []
  for (let w = 0; w < 3; w++) {
    const run = cyl(0.045, 0.045, 8, copper, 0, 0, 0, 12)
    run.rotation.z = Math.PI / 2
    onWall(run, w, 0, H - 0.95, 0.16)
    for (const side of [-2.6, 2.6]) {
      const valve = new THREE.Group().add(
        new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 8, 24), new THREE.MeshStandardMaterial({ color: 0xb3261e, roughness: 0.4 })),
        cyl(0.03, 0.03, 0.14, brass, 0, 0, -0.07, 8).rotateX(Math.PI / 2),
      )
      onWall(valve, w, side, H - 0.95, 0.38)
    }
    const gauge = new THREE.Group().add(cyl(0.2, 0.2, 0.06, brass, 0, 0, 0, 32).rotateX(Math.PI / 2), new THREE.Mesh(new THREE.CircleGeometry(0.17, 32), new THREE.MeshStandardMaterial({ map: gaugeTex, roughness: 0.3 })).translateZ(0.035))
    onWall(gauge, w, 0, H - 1.6, 0.3)
    // Two meshing brass gears, turning (exhibit walls: near the corners, clear of the stands).
    for (const s of [-1, 1]) {
      const big = new THREE.Mesh(gearGeo(0.6, 12), brass)
      const small = new THREE.Mesh(gearGeo(0.4, 8), brass)
      onWall(big, w, s * 4.2, 2.4, 0.12)
      onWall(small, w, s * 4.2 - s * 0.94, 2.6, 0.12)
      big.userData.dynamic = small.userData.dynamic = true
      gears.push({ mesh: big, speed: 0.4 * s }, { mesh: small, speed: -0.6 * s })
    }
  }

  // ——— Corner dough mixers: steel tank with copper bands, glowing caramel porthole, whisk motor, pipe to the main ———
  const whisks: THREE.Object3D[] = []
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
    const cx = sx * (ROOM / 2 - 1.1)
    const cz = sz * (ROOM / 2 - 1.1)
    const tank = new THREE.Group()
    tank.add(box(1.6, 0.4, 1.6, chocolate, 0, 0.2, 0), cyl(0.75, 0.75, 2.4, steel, 0, 1.6, 0, 48))
    tank.add(new THREE.Mesh(new THREE.SphereGeometry(0.75, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2), steel).translateY(2.8))
    for (const y of [0.9, 2.3]) tank.add(new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.04, 8, 48).rotateX(Math.PI / 2), copper).translateY(y))
    tank.add(new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.05, 12, 32), copper).translateY(1.6).translateZ(0.74))
    tank.add(new THREE.Mesh(new THREE.CircleGeometry(0.3, 32), M.light(0xffa040, 0.5)).translateY(1.6).translateZ(0.745))
    tank.add(box(0.4, 0.3, 0.4, chocolate, 0, 3.6, 0))
    const whisk = new THREE.Group().add(cyl(0.03, 0.03, 0.6, steel, 0, 0, 0, 8), box(0.5, 0.04, 0.04, brass, 0, 0.2, 0))
    whisk.position.y = 3.95
    whisk.userData.dynamic = true
    tank.add(whisk)
    whisks.push(whisk)
    tank.position.set(cx, 0, cz)
    tank.lookAt(0, 0, 0) // porthole towards the visitor
    scene.add(tank)
    pipe(new THREE.Vector3(cx + 0.3 * -sx, 3.0, cz + 0.3 * -sz), new THREE.Vector3(cx + 0.3 * -sx, H - 0.6, cz + 0.3 * -sz), 0.06)
    pipe(new THREE.Vector3(cx + 0.3 * -sx, H - 0.6, cz + 0.3 * -sz), new THREE.Vector3(cx + 0.3 * -sx, H - 0.6, sz * (ROOM / 2 - 0.25)), 0.06)
  }

  // ——— Floating "digital cookie" windows ———
  const panels: { mesh: THREE.Mesh; y: number; phase: number }[] = []
  const panel = (w: number, side: number, y: number, tex: THREE.Texture) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.6, 1.0),
      new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.5, transparent: true, opacity: 0.88, roughness: 0.4 }),
    )
    mesh.userData.noCast = mesh.userData.dynamic = true
    onWall(mesh, w, side, y, 0.6)
    panels.push({ mesh, y, phase: panels.length * 1.3 })
  }
  panel(0, 0, 4.0, panelTex('cookies.js', ['document.cookie =', '  "pepites=chocolat";', '// TODO : ne pas manger', '//       la prod']))
  panel(2, 0, 4.0, panelTex('four.log', ['[180°C] cuisson… 87 %', '[WARN] pépite instable', '[OK] cookie compilé', '[ERR] miettes hors limites']))
  panel(1, -2.6, 3.7, panelTex('consentement.exe', ['Ce musée utilise des', 'cookies 🍪 (beaucoup)'], ['Tout accepter', 'Accepter aussi']))
  panel(1, 2.6, 3.7, panelTex('Set-Cookie', ['HTTP/1.1 200 OK', 'Set-Cookie: gout=choco', 'Set-Cookie: calories=0', 'Max-Age: le goûter']))
  panel(3, -3.4, 3.6, panelTex('labo@cookie:~$', ['$ make cookies -j8', '$ sudo croquer --force', 'Refusé : RGPD', '$ █']))
  panel(3, 3.4, 3.6, panelTex('Vider le cache ?', ['Cela supprimera', '3 482 cookies.', 'Irréversible et triste.'], ['Annuler', 'Annuler aussi']))

  // ——— Exit portal (+z wall): frame of stacked giant cookies around a swirling purple surface ———
  const portal = new THREE.Group()
  {
    const proto = cookieMesh(0.42)
    const [dough, ...chips] = proto.children as THREE.Mesh[]
    const chipGeo = mergeGeometries(chips.map((c) => c.geometry.clone().translate(c.position.x, c.position.y, c.position.z)))
    const mats: THREE.Matrix4[] = []
    const q = new THREE.Quaternion()
    const e = new THREE.Euler()
    const add = (x: number, y: number, z: number, rx: number, ry: number, rz: number) =>
      mats.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), new THREE.Vector3(1, 1, 1)))
    for (const sx of [-1.75, 1.75]) for (let i = 0; i < 23; i++) add(sx + (rnd() - 0.5) * 0.06, 0.1 + i * 0.19, 0, (rnd() - 0.5) * 0.08, rnd() * 6, (rnd() - 0.5) * 0.08) // piles
    for (let i = 0; i < 5; i++) add(-1.4 + i * 0.7, 4.68, 0.05, Math.PI / 2, 0, rnd() * 6) // lintel, standing
    for (let i = 0; i < 4; i++) add(-1.05 + i * 0.7, 0.1, 0.1, 0, rnd() * 6, 0) // sill
    for (const [geo, mat] of [[dough.geometry, dough.material], [chipGeo, chips[0]!.material]] as const) {
      const inst = new THREE.InstancedMesh(geo, mat as THREE.Material, mats.length)
      mats.forEach((m, i) => inst.setMatrixAt(i, m))
      portal.add(inst)
    }
    const surface = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 4.1), portalShader(time))
    surface.position.y = 2.24
    surface.userData.noCast = true
    portal.add(surface)
    portal.add(motes(70, () => [(rnd() - 0.5) * 2.4, 0.3 + rnd() * 3.6, 0.05], new THREE.Vector3(0, 0.6, 1.4), 0xd36bff, 0.09, time, 0.22))
    const label = sign('SORTIE · HALL', 2.6, 0.42, { fg: '#f4d9ff', glow: LIGHTING.textGlow, font: `700 SIZEpx system-ui, 'Helvetica Neue', Arial, sans-serif` })
    label.position.set(0, 5.35, 0)
    portal.add(label)
    const glow = new THREE.PointLight(0xb04dff, 14, 9, 2)
    glow.position.set(0, 2.3, 1.2)
    portal.add(glow)
  }
  portal.userData.pick = 'exit'
  portal.position.z = ROOM / 2 - 0.5
  portal.rotation.y = Math.PI
  scene.add(portal)

  // ——— Light: warm fill, four pendant lamps ———
  scene.add(new THREE.HemisphereLight(0xffe6c0, 0x2a160a, 0.45))
  for (const [x, z] of [[-3, -3], [3, -3], [3, 3], [-3, 3]] as const) {
    const l = new THREE.PointLight(0xffd9a0, 14, 13, 2)
    l.position.set(x, H - 1.0, z)
    scene.add(l, cyl(0.012, 0.012, 0.8, copper, x, H - 0.4, z, 6), new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), M.light(0xffd9a0, 3)).translateX(x).translateY(H - 0.85).translateZ(z))
  }

  // ——— The five cookies: pastry stand, alien beam, levitating cookie with its description on the back ———
  type Live = {
    c: LabCookie
    pivot: THREE.Group // position, facing the centre, scale
    spinner: THREE.Group // the 180° flip
    model: Model
    plate: THREE.Mesh | null
    half: number // half height of the model, to centre it at eye level when flipped
    home: THREE.Vector3
    near: THREE.Vector3
    scale: number
    phase: number
    boost: THREE.IUniform
  }
  const live: Live[] = []
  const dress = (l: Live, model: Model) => {
    l.spinner.remove(l.model.object)
    if (l.plate) {
      l.spinner.remove(l.plate)
      l.plate.geometry.dispose()
    }
    l.model = model
    l.spinner.add(model.object)
    // The plate is fitted to whichever model is shown: centred on it, glued to its back.
    const b = new THREE.Box3().setFromObject(model.object)
    const size = b.getSize(new THREE.Vector3())
    const plate = new THREE.Mesh(new THREE.CircleGeometry((Math.min(size.x, size.y) / 2) * 0.92, 64), new THREE.MeshStandardMaterial({ map: cardTex(l.c), roughness: 0.7 }))
    plate.position.set((b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, b.min.z - 0.004)
    plate.rotation.y = Math.PI
    l.spinner.add(plate)
    l.plate = plate
    l.half = size.y / 2
  }
  const base = buildModel[cookieModel.model]
  for (const w of [0, 1, 2] as const) {
    const group = cookies.filter((c) => c.wall === w)
    const { yaw, fwd, right } = wallFrame(w)
    group.forEach((c, j) => {
      const side = group.length === 1 ? 0 : (j - (group.length - 1) / 2) * 3.4
      const pos = fwd.clone().multiplyScalar(HOME).addScaledVector(right, side)
      const k = c.big ? 1.25 : 1

      // Pastry stand: chocolate base, biscuit drum, cream drip, chocolate cap, cake-stand plate, alien emitter ring.
      const stand = new THREE.Group()
      stand.add(cyl(0.75, 0.85, 0.25, chocolate, 0, 0.125, 0))
      stand.add(cyl(0.6, 0.6, 0.55, M.matte(0xd9a066, 0.75), 0, 0.525, 0))
      stand.add(new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.05, 10, 48).rotateX(Math.PI / 2), cream).translateY(0.79))
      stand.add(cyl(0.7, 0.65, 0.12, chocolate, 0, 0.86, 0))
      stand.add(cyl(0.8, 0.8, 0.03, steel, 0, 0.935, 0, 64))
      stand.add(new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.022, 8, 64).rotateX(Math.PI / 2), M.light(0x9dff6a, 2.2)).translateY(0.955))
      const plaque = sign(c.name, 0.82, 0.2, { bg: '#2b170c', fg: '#f2c27a', border: '#c8873a', font: `600 SIZEpx Georgia, 'Times New Roman', serif` })
      plaque.position.set(0, 0.5, 0.64)
      stand.add(plaque)
      stand.position.copy(pos)
      stand.rotation.y = yaw
      stand.scale.setScalar(k)
      scene.add(stand)
      const top = 0.955 * k

      // Alien beam from the stand to the ceiling, with rising motes.
      const boost = { value: 0 }
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.72 * k, 0.72 * k, H - top, 48, 1, true), beamShader(time, boost))
      beam.position.set(pos.x, top + (H - top) / 2, pos.z)
      beam.userData.noCast = true
      scene.add(beam)
      const motesR = 0.65 * k
      const m = motes(40, () => { const a = rnd() * Math.PI * 2; const r = Math.sqrt(rnd()) * motesR; return [Math.cos(a) * r, 0, Math.sin(a) * r] }, new THREE.Vector3(0, 3.2, 0), j % 2 ? 0xb67dff : 0x7dffa8, 0.07, time)
      m.position.set(pos.x, top, pos.z)
      scene.add(m)
      const under = new THREE.PointLight(0x7dff9a, 3, 3, 2)
      under.position.set(pos.x, top + 0.25, pos.z)
      const spot = new THREE.SpotLight(th.light, 40 * k, 12, 0.32, 0.6)
      spot.position.copy(pos).addScaledVector(fwd, -1.6).setY(H - 0.2)
      spot.target.position.set(pos.x, top + 0.9, pos.z)
      scene.add(under, spot, spot.target)

      const spinner = new THREE.Group()
      const pivot = new THREE.Group().add(spinner)
      pivot.rotation.y = yaw
      pivot.userData.pick = c
      pivot.userData.dynamic = true
      scene.add(pivot)
      const l: Live = {
        c, pivot, spinner, model: { object: new THREE.Object3D() }, plate: null, half: 0.55,
        home: new THREE.Vector3(pos.x, top + 0.35 * k, pos.z),
        near: fwd.clone().multiplyScalar(NEAR),
        scale: c.big ? 1.45 : 1, phase: live.length * 1.7, boost,
      }
      dress(l, base())
      pivot.position.copy(l.home)
      pivot.scale.setScalar(l.scale)
      live.push(l)
    })
  }
  // One file for all five stands: each loads its own copy (the browser caches the download).
  const asset = assets[cookieModel.id]
  if (asset)
    for (const l of live)
      loadAsset(asset).then(
        (m) => !disposed && dress(l, m),
        (err) => console.warn(`[assets] ${cookieModel.id}: ${asset.src} not loaded, built-in cookie kept`, err),
      )

  // ——— Navigation arrows and picking ———
  scene.add(camera)
  const arrows = navArrows(camera, th.accent)
  const relabel = () => arrows.label(title(leftView.value), title(rightView.value))
  relabel()
  watch(view, relabel)
  let arrowHover: -1 | 0 | 1 = 0

  const pickables = [...arrows.objects, ...live.map((l) => l.pivot), portal]
  type Pick = LabCookie | 'exit' | -1 | 1
  canvas.addEventListener('pointermove', (e) => {
    mouse.x = e.clientX
    mouse.y = e.clientY
    const p = leaving === -1 ? pickAt<Pick>(e, camera, pickables) : null
    arrowHover = p === -1 || p === 1 ? p : 0
    hovered.value = p === 'exit' || (p && typeof p === 'object') ? (p as LabCookie | 'exit') : null
    canvas.style.cursor = p ? 'pointer' : 'default'
  })
  canvas.addEventListener('click', (e) => {
    if (leaving !== -1) return
    const p = pickAt<Pick>(e, camera, pickables)
    if (p === -1 || p === 1) {
      arrows.press(p)
      turn(p)
    } else if (p === 'exit') leave()
    else if (p) flipped.value = flipped.value === p ? null : p // one cookie at a time: flipping another turns this one back
    else flipped.value = null
  })

  const target = new THREE.Vector3()
  return (t, dt) => {
    time.value = t
    camera.rotation.y += (targetYaw - camera.rotation.y) * Math.min(1, dt * 5)
    if (leaving >= 0) {
      leaving += dt
      camera.position.z += (ROOM / 2 - camera.position.z) * Math.min(1, dt * 1.6) // drawn into the portal
      if (leaving > 0.9) {
        leaving = -2 // emit once
        emit('exit')
      }
    } else if (leaving === -1) camera.position.z += (0 - camera.position.z) * Math.min(1, dt * 2)
    arrows.update(dt, arrowHover)
    for (const l of live) {
      const isFlip = flipped.value === l.c
      const active = isFlip || hovered.value === l.c
      const bob = Math.sin(t * 1.1 + l.phase) * 0.07
      if (isFlip) target.copy(l.near).setY(EYE - l.half * 1.2 + bob * 0.3)
      else target.copy(l.home).setY(l.home.y + bob)
      l.pivot.position.lerp(target, Math.min(1, dt * 3))
      l.pivot.scale.setScalar(THREE.MathUtils.lerp(l.pivot.scale.x, isFlip ? 1.2 : l.scale * (active ? 1.06 : 1), Math.min(1, dt * 4)))
      l.spinner.rotation.y += ((isFlip ? Math.PI : 0) - l.spinner.rotation.y) * Math.min(1, dt * 4)
      l.spinner.rotation.z = isFlip ? 0 : Math.sin(t * 0.7 + l.phase) * 0.04 // slight wobble while floating
      l.boost.value += ((active ? 1 : 0) - l.boost.value) * Math.min(1, dt * 4)
      l.model.update?.(t, active)
    }
    for (const g of gears) g.mesh.rotation.z += g.speed * dt
    for (const w of whisks) w.rotation.y = t * 3
    for (const p of panels) p.mesh.position.y = p.y + Math.sin(t * 0.6 + p.phase) * 0.06
  }
})
</script>

<template>
  <div class="room" :style="{ '--accent': '#' + room.theme.accent.toString(16).padStart(6, '0') }">
    <div ref="host" class="canvas" />

    <header class="hud top">
      <h1>{{ room.name }}</h1>
      <p>{{ view === DOOR ? 'Portail de sortie' : `Mur ${view + 1}/3 · ${title(view)}` }}</p>
    </header>

    <footer class="hud bottom">
      <button v-if="view === DOOR" class="exit" @click="leave()">Retour au hall</button>
      <p v-else class="hint">{{ flipped ? 'Cliquez à nouveau sur le cookie pour le retourner.' : 'Cliquez sur un cookie pour découvrir ce qui est écrit au dos.' }}</p>
    </footer>

    <div v-if="hovered && hovered !== flipped" class="tooltip" :style="{ left: mouse.x + 16 + 'px', top: mouse.y + 16 + 'px' }">
      <strong v-if="hovered === 'exit'">Retour au hall</strong>
      <template v-else><strong>{{ hovered.name }}</strong><span>{{ hovered.teaser }}</span></template>
    </div>

    <!-- The back of the cookie is a texture: screen readers get its text here. -->
    <p class="sr-only" aria-live="polite">{{ flipped ? `${flipped.name}. ${flipped.description}` : '' }}</p>
  </div>
</template>

<style scoped>
.room { position: fixed; inset: 0; font-family: system-ui, sans-serif; color: #fff; }
.canvas { position: absolute; inset: 0; }
.hud { position: absolute; z-index: 1; left: 50%; transform: translateX(-50%); text-align: center; }
.top { top: 16px; text-shadow: 0 1px 4px #000a; pointer-events: none; }
.top h1 { margin: 0; font-size: 1.4rem; }
.top p { margin: 4px 0 0; opacity: 0.9; }
.bottom { bottom: 16px; }
.hint { margin: 0; text-shadow: 0 1px 4px #000; }
button { font: inherit; cursor: pointer; border: none; border-radius: 999px; color: #fff; backdrop-filter: blur(6px); }
.exit { background: #8a2be2; font-size: 1.1rem; padding: 14px 28px; box-shadow: 0 0 24px #b04dff88; }
.exit:hover, .exit:focus-visible { background: #a347ff; outline: 2px solid #fff8; }
.tooltip { position: fixed; z-index: 2; pointer-events: none; display: flex; flex-direction: column; gap: 2px; max-width: 260px; padding: 8px 12px; border-radius: 8px; background: #000c; border: 1px solid #c8873a66; font-size: 0.9rem; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
</style>
