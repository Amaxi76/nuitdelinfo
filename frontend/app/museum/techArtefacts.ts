import * as THREE from 'three'
import type { ArtefactId } from '~/data/techLab'
import { box, cyl } from '~/museum/architecture'
import { M } from '~/museum/materials'
import type { Model } from '~/museum/models'

// The 6 artefacts of the tech lab, one builder each. An artefact is a placeholder "core" (the object itself)
// plus its effects (rings, lights, holograms) around it. dress() swaps only the core for a loaded file,
// so the effects stay when you replace a placeholder with your own model (data/assets.ts).
// Every artefact stands on y = 0, front towards +z, about SIZE tall.
export const SIZE = 0.75

export interface Artefact {
  object: THREE.Group
  dress(model: Model): void
  update(t: number, active: boolean): void
}

const holo = (color: number, opacity: number) =>
  new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })

function canvasTex(w: number, h: number, paint: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  paint(c.getContext('2d')!)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

// Shared plumbing: a core group (swappable) and a per-frame tick for the effects.
function artefact(placeholder: THREE.Object3D, tick: (t: number, active: boolean, core: THREE.Group) => void, onDress?: (o: THREE.Object3D) => void): Artefact {
  const object = new THREE.Group()
  const core = new THREE.Group().add(placeholder)
  object.add(core)
  let model: Model | null = null
  return {
    object,
    dress(m) {
      core.clear()
      core.add(m.object)
      model = m
      onDress?.(m.object)
    },
    update(t, active) {
      model?.update?.(t, active)
      tick(t, active, core)
    },
  }
}

// 1. Hyperdrive: internal parts spin, blue pulses, a wobbling field shell fakes space distortion.
function hyperdrive(): Artefact {
  const ph = new THREE.Group()
  const hull = M.metal(0x2a3550, 0.35)
  ph.add(cyl(0.3, 0.34, 0.12, hull, 0, 0.06, 0), cyl(0.3, 0.34, 0.12, hull, 0, 0.69, 0))
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4
    ph.add(box(0.06, 0.55, 0.06, hull, Math.cos(a) * 0.28, 0.375, Math.sin(a) * 0.28))
  }
  const rotor = new THREE.Group()
  for (let i = 0; i < 3; i++) rotor.add(new THREE.Mesh(new THREE.TorusGeometry(0.16 - i * 0.03, 0.02, 8, 32), M.metal(0x8fa4c8, 0.3)).rotateX(Math.PI / 2).translateZ(-0.25 - i * 0.12))
  rotor.add(cyl(0.05, 0.05, 0.5, M.light(0x4d8dff, 2.4), 0, 0.375, 0, 16))
  ph.add(rotor)

  const pulse = M.light(0x3d7bff, 2).clone() as THREE.MeshStandardMaterial // animated: own copy, M.* is cached and shared
  const ringA = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.012, 8, 64), pulse)
  const ringB = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.008, 8, 64), pulse)
  const field = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 2), new THREE.MeshBasicMaterial({ color: 0x5b8cff, wireframe: true, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false }))
  const light = new THREE.PointLight(0x3d7bff, 2, 3, 2)
  for (const o of [ringA, ringB, field, light]) o.position.y = SIZE / 2
  const a = artefact(ph, (t, active, core) => {
    rotor.rotation.y = t * 2.4
    ringA.rotation.set(t * 0.9, t * 0.5, 0)
    ringB.rotation.set(-t * 0.6, 0, t * 0.8)
    const p = 0.5 + 0.5 * Math.sin(t * 3)
    pulse.emissiveIntensity = 1.6 + p * 1.6
    light.intensity = (active ? 3 : 1.5) + p * 2
    field.scale.set(1 + Math.sin(t * 2.1) * 0.05, 1 + Math.sin(t * 2.7 + 1) * 0.06, 1 + Math.sin(t * 1.7 + 2) * 0.05)
    field.rotation.y = -t * 0.3
    core.rotation.y = t * 0.35 // the whole engine turns too, so a loaded file without rigged parts still moves
  }, (o) => {
    // The provided file only ships the retired spec/gloss material: give it a dark blue metal instead.
    o.traverse((m) => {
      if (m instanceof THREE.Mesh) m.material = new THREE.MeshStandardMaterial({ color: 0x323c66, metalness: 0.75, roughness: 0.32, side: THREE.DoubleSide })
    })
  })
  a.object.add(ringA, ringB, field, light)
  return a
}

// 2. Time device: Y-shaped glowing tubes, scrolling date digits, a floating theory sheet, temporal jitter.
function timeDevice(): Artefact {
  const ph = new THREE.Group()
  const casing = M.brushed(0x8a8f96)
  ph.add(box(0.46, 0.6, 0.16, casing, 0, 0.3, 0))
  ph.add(box(0.38, 0.5, 0.01, M.matte(0x0b0d12, 0.6), 0, 0.3, 0.081))
  const tube = M.light(0xfff2b0, 2).clone() as THREE.MeshStandardMaterial
  for (const a of [Math.PI / 2, Math.PI / 2 + (2 * Math.PI) / 3, Math.PI / 2 - (2 * Math.PI) / 3]) {
    const t = cyl(0.018, 0.018, 0.2, tube, 0, 0, 0, 12)
    t.position.set(-Math.cos(a) * 0.1, 0.3 - Math.sin(a) * 0.1, 0.09)
    t.rotation.z = a + Math.PI / 2
    ph.add(t)
  }
  ph.add(new THREE.Mesh(new THREE.SphereGeometry(0.03, 16, 12), tube).translateY(0.3).translateZ(0.09))
  ph.add(box(0.46, 0.6, 0.01, M.glass(0xd6e8ff), 0, 0.3, 0.095))

  const digitsTex = canvasTex(1024, 64, (g) => {
    g.fillStyle = '#000'
    g.fillRect(0, 0, 1024, 64)
    g.font = '600 40px ui-monospace, Menlo, monospace'
    g.fillStyle = '#ff5a3c'
    g.fillText('OCT 26 1985 01:21 · NOV 05 1955 06:00 · OCT 21 2015 16:29 ·', 8, 46)
  })
  digitsTex.wrapS = THREE.RepeatWrapping
  digitsTex.repeat.x = 0.45
  const digits = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.07), new THREE.MeshBasicMaterial({ map: digitsTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }))
  digits.position.set(0, SIZE - 0.04, 0.05)

  const sheetTex = canvasTex(256, 340, (g) => {
    g.fillStyle = 'rgba(10,40,70,0.85)'
    g.fillRect(0, 0, 256, 340)
    g.strokeStyle = '#6fe8ff'
    g.lineWidth = 3
    g.strokeRect(4, 4, 248, 332)
    g.fillStyle = '#bff6ff'
    g.font = '600 20px Georgia, serif'
    g.fillText('Convecteur temporel', 18, 38)
    g.font = '16px ui-monospace, Menlo, monospace'
    const lines = ['P = 1,21 GW', 'v ≥ 88 mph', 'Δt = ∮ Φ(v) dτ', '', 'E. Brown, 05/11/1955', '— à vérifier —']
    lines.forEach((l, i) => g.fillText(l, 18, 82 + i * 30))
    g.strokeStyle = '#6fe8ff88'
    g.beginPath()
    g.moveTo(40, 300)
    g.lineTo(128, 250)
    g.lineTo(216, 300)
    g.moveTo(128, 250)
    g.lineTo(128, 320)
    g.stroke()
  })
  const sheetMat = new THREE.MeshBasicMaterial({ map: sheetTex, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.345), sheetMat)
  sheet.position.set(0.38, 0.45, 0.02)

  const a = artefact(ph, (t, active, core) => {
    digitsTex.offset.x = (t * 0.06) % 1
    const k = (t * 2.5) % 1 // energy runs down the three tubes in turn
    tube.emissiveIntensity = 1.4 + 1.8 * Math.max(0, Math.sin(k * Math.PI)) * (active ? 1.4 : 1)
    sheet.position.y = 0.45 + Math.sin(t * 1.2) * 0.03
    sheet.rotation.y = -0.4 + Math.sin(t * 0.7) * 0.15
    // Micro temporal distortion: a short shudder and a flicker about every 3 s.
    const glitch = (t % 3.1) < 0.12
    core.position.x = glitch ? Math.sin(t * 90) * 0.012 : 0
    sheetMat.opacity = glitch ? 0.35 : 0.85
    digits.visible = !glitch || Math.sin(t * 70) > 0
  })
  a.object.add(digits, sheet)
  return a
}

// 3. Arc reactor: concentric rings turning both ways around a pulsing core.
function arcReactor(): Artefact {
  const ph = new THREE.Group()
  const silver = M.metal(0xc8ccd2, 0.25)
  const c = SIZE / 2
  ph.add(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.08, 64).rotateX(Math.PI / 2), M.metal(0x3a3f47, 0.4)).translateY(c))
  for (const r of [0.33, 0.24]) ph.add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.022, 12, 64), silver).translateY(c).translateZ(0.04))
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2
    const coil = box(0.05, 0.08, 0.05, M.metal(0xb87333, 0.3), Math.cos(a) * 0.285, c + Math.sin(a) * 0.285, 0.05)
    coil.rotation.z = a
    ph.add(coil)
  }

  const glow = M.light(0x7ff4ff, 2.2).clone() as THREE.MeshStandardMaterial
  const core = new THREE.Mesh(new THREE.CircleGeometry(0.11, 48), glow)
  core.position.set(0, c, 0.08)
  const ringIn = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.014, 8, 6), glow) // hexagonal inner ring
  const ringOut = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.01, 8, 64), holo(0x56e8ff, 0.7))
  for (const o of [ringIn, ringOut]) o.position.set(0, c, 0.1)
  const halo = new THREE.Mesh(new THREE.CircleGeometry(0.3, 48), holo(0x3ad8ff, 0.18))
  halo.position.set(0, c, 0.11)
  const light = new THREE.PointLight(0x5fe6ff, 2, 3, 2)
  light.position.set(0, c, 0.4)

  const a = artefact(ph, (t, active) => {
    const p = 0.5 + 0.5 * Math.sin(t * 2.2)
    glow.emissiveIntensity = 1.8 + p * 1.6
    halo.scale.setScalar(0.85 + p * 0.3)
    light.intensity = (active ? 3 : 1.6) + p * 1.5
    ringIn.rotation.z = t * 0.8
    ringOut.rotation.z = -t * 0.5
    ringOut.rotation.x = Math.sin(t * 0.6) * 0.25
  })
  a.object.add(core, ringIn, ringOut, halo, light)
  return a
}

// 4. Thermomix: a virtual touch screen that lights up and holographic steam rising from the lid.
function thermomix(): Artefact {
  const ph = new THREE.Group()
  const white = M.ceramic(0xf2f3f5)
  ph.add(box(0.42, 0.3, 0.42, white, 0, 0.15, 0))
  ph.add(cyl(0.15, 0.12, 0.34, M.brushed(0xcfd3d8), 0, 0.47, -0.03, 32))
  ph.add(cyl(0.16, 0.16, 0.04, white, 0, 0.66, -0.03, 32))
  ph.add(box(0.18, 0.1, 0.02, M.matte(0x111111, 0.4), 0, 0.2, 0.215))

  const screenTex = canvasTex(320, 200, (g) => {
    g.fillStyle = 'rgba(0,30,40,0.9)'
    g.fillRect(0, 0, 320, 200)
    g.strokeStyle = '#43f0c5'
    g.lineWidth = 4
    g.strokeRect(3, 3, 314, 194)
    g.fillStyle = '#c9fff1'
    g.font = '600 26px system-ui, sans-serif'
    g.fillText('Vorwerk 19', 20, 44)
    g.font = '22px system-ui, sans-serif'
    g.fillText('98 °C · vitesse 4', 20, 92)
    g.fillText('Mode : Révolution', 20, 128)
    g.fillStyle = '#43f0c5'
    g.fillRect(20, 156, 200, 14)
  })
  const screenMat = new THREE.MeshBasicMaterial({ map: screenTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.19), screenMat)
  screen.position.set(0.02, 0.42, 0.3)
  screen.rotation.x = -0.25

  const steamMat = holo(0xbff8ff, 0.3)
  const puffs = Array.from({ length: 12 }, (_, i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), steamMat.clone())
    m.userData.phase = i / 12
    return m
  })
  const a = artefact(ph, (t, active) => {
    // Screen: off, wakes up, stays on, fades out, every 5 s (always on while hovered).
    const s = (t % 5) / 5
    screenMat.opacity = active ? 0.95 : s < 0.15 ? 0 : s < 0.25 ? (s - 0.15) * 9.5 : s < 0.85 ? 0.95 : (1 - s) * 6.3
    for (const p of puffs) {
      const life = (p.userData.phase + t * 0.25) % 1
      p.position.set(Math.sin(t + p.userData.phase * 20) * 0.04 * life, SIZE * 0.9 + life * 0.45, -0.03 + Math.cos(t * 1.3 + p.userData.phase * 9) * 0.03)
      p.scale.setScalar(0.6 + life * 1.8)
      ;(p.material as THREE.MeshBasicMaterial).opacity = Math.sin(life * Math.PI) * 0.28
    }
  })
  a.object.add(screen, ...puffs)
  return a
}

// 5. iPhone 6: turns slowly on itself, its screen lights up now and then.
function iphone(): Artefact {
  const ph = new THREE.Group()
  ph.add(box(0.34, 0.7, 0.035, M.metal(0xb9bcc0, 0.3), 0, 0.35, 0))
  ph.add(box(0.33, 0.69, 0.005, M.matte(0x0a0a0a, 0.2), 0, 0.35, 0.018))
  const screen = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0x9fd0ff, emissiveIntensity: 0 })
  ph.add(new THREE.Mesh(new THREE.PlaneGeometry(0.29, 0.52), screen).translateY(0.36).translateZ(0.0215))
  ph.add(cyl(0.025, 0.025, 0.004, M.metal(0x888888), 0, 0.06, 0.021, 24).rotateX(Math.PI / 2))
  let screens = [screen]

  const halo = new THREE.Mesh(new THREE.CircleGeometry(0.42, 48), holo(0x6fb8ff, 0.08))
  halo.position.set(0, SIZE / 2, -0.12)
  const a = artefact(ph, (t, active, core) => {
    core.rotation.y = t * 0.45
    const on = active || (t % 4.2) > 2.6 // lights up for ~1.6 s every 4.2 s
    for (const m of screens) m.emissiveIntensity += ((on ? 0.9 : 0) - m.emissiveIntensity) * 0.12
  }, (o) => {
    // The provided file has a material named "screen": make it the one that lights up.
    screens = []
    o.traverse((m) => {
      if (!(m instanceof THREE.Mesh)) return
      const mats = Array.isArray(m.material) ? m.material : [m.material]
      m.material = mats.map((mat: THREE.Material) => {
        if (!/screen/i.test(mat.name)) return mat
        const lit = new THREE.MeshStandardMaterial({ color: 0x050608, emissive: 0x9fd0ff, emissiveIntensity: 0, roughness: 0.15 })
        screens.push(lit)
        return lit
      })
      if (m.material.length === 1) m.material = m.material[0]!
    })
    if (!screens.length) screens = [screen]
  })
  a.object.add(halo)
  return a
}

// 6. Snapchat filter: a translucent holographic face; a scan line passes, then the dog filter appears.
function snapFilter(): Artefact {
  const ph = new THREE.Group()
  const faceMat = holo(0x5fe0ff, 0.22)
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.2, 32, 24), faceMat)
  face.scale.set(0.95, 1.25, 0.9)
  face.position.y = 0.36
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.205, 14, 10), new THREE.MeshBasicMaterial({ color: 0x9ff4ff, wireframe: true, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }))
  face.add(mesh)
  for (const x of [-0.07, 0.07]) face.add(new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 8), holo(0xffffff, 0.7)).translateX(x).translateY(0.04).translateZ(0.17))
  ph.add(face)

  const filter = new THREE.Group()
  const fur = new THREE.MeshStandardMaterial({ color: 0x8a5a3a, emissive: 0x8a5a3a, emissiveIntensity: 0.4, transparent: true, opacity: 0.9 })
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.18, 16), fur)
    ear.scale.z = 0.4
    ear.position.set(s * 0.13, 0.62, 0)
    ear.rotation.z = -s * 0.5
    filter.add(ear)
  }
  filter.add(new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), M.matte(0x111111, 0.3)).translateY(0.34).translateZ(0.2))
  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), new THREE.MeshStandardMaterial({ color: 0xff6f9a, emissive: 0xff6f9a, emissiveIntensity: 0.5 }))
  tongue.scale.set(1, 1.6, 0.4)
  tongue.position.set(0, 0.22, 0.17)
  filter.add(tongue)
  const scan = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.004, 6, 48).rotateX(Math.PI / 2), holo(0xffe96b, 0.8))

  const a = artefact(ph, (t, active, core) => {
    const s = (t % 6) / 6 // 0–0.25 scan, 0.25–0.35 filter pops in, then held, 0.9–1 fades away
    scan.visible = s < 0.25
    scan.position.y = 0.66 - (s / 0.25) * 0.6
    const on = active ? 1 : s < 0.25 ? 0 : s < 0.35 ? (s - 0.25) * 10 : s < 0.9 ? 1 : (1 - s) * 10
    filter.scale.setScalar(Math.max(0.001, on))
    tongue.scale.y = 1.6 + Math.sin(t * 6) * 0.3 * on
    core.scale.set(1 + on * 0.06, 1 - on * 0.04, 1) // facial transformation: wider, rounder face
    faceMat.opacity = 0.18 + on * 0.08
    a.object.rotation.y = Math.sin(t * 0.5) * 0.4
  })
  a.object.add(filter, scan)
  return a
}

export const buildArtefact: Record<ArtefactId, () => Artefact> = {
  hyperdrive,
  'convecteur-temporel': timeDevice,
  'reacteur-arc': arcReactor,
  thermomix,
  'iphone-6': iphone,
  'filtre-snapchat': snapFilter,
}
