import * as THREE from 'three'
import { box } from '~/museum/architecture'
import { M } from '~/museum/materials'

export function wrapCarouselIndex(index: number, length: number): number {
  return ((index % length) + length) % length
}

export function computeSlotStyle(k: number) {
  const a = Math.abs(k)
  return {
    transform: `translateX(${k * 64}%) translateZ(${-a * 170}px) rotateY(${-Math.sign(k) * Math.min(a, 1) * 30}deg) scale(${k ? 0.82 : 1.06})`,
    zIndex: 10 - a,
    visibility: a >= 3 ? ('hidden' as const) : undefined,
  }
}

export function computeCardStyle(rx: number, ry: number, dragging: boolean) {
  const r = THREE.MathUtils.degToRad
  return {
    transform: `rotateX(${rx}deg) rotateY(${ry}deg)`,
    transition: dragging ? 'none' : undefined,
    '--px': `${50 + 45 * Math.sin(r(ry))}%`,
    '--py': `${50 - 45 * Math.sin(r(rx))}%`,
  }
}

export function playMemeJingle(actx: AudioContext, i: number): () => void {
  void actx.resume()
  const g = actx.createGain()
  const o = actx.createOscillator()
  o.type = 'square'
  o.connect(g).connect(actx.destination)
  const t0 = actx.currentTime
  const notes = [0, 4, 7, 12, 7, 4, 12, 16].map((s, n) => s + ((i + n) % 3 === 0 ? -5 : 0))
  notes.forEach((s, n) => o.frequency.setValueAtTime(196 * 2 ** ((i + s) / 12), t0 + n * 0.12))
  const end = t0 + notes.length * 0.12
  g.gain.setValueAtTime(0.05, t0)
  g.gain.setValueAtTime(0.05, end - 0.03)
  g.gain.linearRampToValueAtTime(0, end)
  o.start(t0)
  o.stop(end)
  return () => {
    try {
      o.stop()
    } catch {
      // Oscillator already ended
    }
    g.disconnect()
  }
}

export function buildMemeArcadeScene(scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
  const bg = 0x0a0614
  scene.background = new THREE.Color(bg)
  scene.fog = new THREE.Fog(bg, 12, 70)
  camera.position.set(0, 1.6, 9)
  camera.rotation.x = 0.06

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: bg, roughness: 0.3, metalness: 0.6 }),
  )
  floor.userData.noCast = true
  const grid = new THREE.GridHelper(200, 100)
  const gridMat = grid.material as THREE.LineBasicMaterial
  gridMat.vertexColors = false
  grid.position.y = 0.01
  scene.add(floor, grid)

  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')!
  const grad = g.createLinearGradient(0, 0, 0, 256)
  grad.addColorStop(0, '#ffe14d')
  grad.addColorStop(1, '#ff2d95')
  g.fillStyle = grad
  g.beginPath()
  g.arc(128, 128, 128, 0, Math.PI * 2)
  g.fill()
  g.globalCompositeOperation = 'destination-out'
  for (let y = 140, h = 3; y < 256; y += 18, h += 2) g.fillRect(0, y, 256, h)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  const sun = new THREE.Mesh(new THREE.PlaneGeometry(34, 34), new THREE.MeshBasicMaterial({ map: tex, transparent: true, fog: false }))
  sun.position.set(0, 9, -75)
  scene.add(sun)

  for (let z = -4, i = 0; z > -64; z -= 9, i++) {
    for (const s of [-1, 1]) {
      scene.add(box(0.16, 7, 0.16, M.light(i % 2 ? 0x2ad4ff : 0xff4fd8, 2.2), s * 9, 3.5, z))
    }
  }

  scene.add(new THREE.HemisphereLight(0x7c5cff, 0x0a0614, 0.4))
  const rgb = new THREE.PointLight(0xffffff, 60, 30, 2)
  rgb.position.set(0, 4, 0)
  scene.add(rgb)
  const target = new THREE.Color()

  return {
    grid,
    rgb,
    update(t: number, dt: number, hexColor: string) {
      camera.position.z += (4 - camera.position.z) * Math.min(1, dt * 1.5)
      grid.position.z = (t * 3) % 2
      target.set(hexColor)
      rgb.color.lerp(target, Math.min(1, dt * 3))
      gridMat.color.lerp(target, Math.min(1, dt * 3))
    },
  }
}
