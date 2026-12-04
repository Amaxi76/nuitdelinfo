import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import type { Model } from './models'

// External 3D model for one exhibit. Files live in public/models/<exhibit-id>/; see docs/import-modeles-3d.md.
export interface AssetConfig {
  src: string // e.g. '/models/velo/velo.glb' (.glb, .gltf or .fbx)
  size?: number // largest dimension after loading, metres; omit to keep the file's own scale
  scale?: number // extra factor, after size
  offset?: [x: number, y: number, z: number] // metres, after centring on the stand
  rotation?: [x: number, y: number, z: number] // degrees, to face the visitor (+z)
  idle?: string // clip name looped all the time
  hover?: {
    clip?: string // clip played while hovered; it runs backwards on leave, back to the first frame
    glow?: number // emissive glow while hovered, 0–1 (kept below the bloom threshold)
    glowColor?: number
  }
}

const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)

async function load(src: string): Promise<{ scene: THREE.Object3D; clips: THREE.AnimationClip[] }> {
  if (/\.fbx$/i.test(src)) {
    const { FBXLoader } = await import('three/examples/jsm/loaders/FBXLoader.js') // only fetched if an FBX is used
    const o = await new FBXLoader().loadAsync(src)
    return { scene: o, clips: o.animations }
  }
  const g = await gltf.loadAsync(src)
  return { scene: g.scene, clips: g.animations }
}

// Loads the file and returns it as a Model (same contract as the built-in ones): base on y = 0, centred,
// idle clip looping, hover clip and glow driven by `active`.
export async function loadAsset(cfg: AssetConfig): Promise<Model> {
  const { scene, clips } = await load(cfg.src)
  const fit = new THREE.Group()
  const inner = new THREE.Group().add(scene)
  if (cfg.rotation) inner.rotation.set(...(cfg.rotation.map(THREE.MathUtils.degToRad) as [number, number, number]))
  fit.add(inner)

  // Size, then sit on the stand: centred in x/z, base at y = 0.
  const box = new THREE.Box3().setFromObject(inner)
  const dim = box.getSize(new THREE.Vector3())
  const k = (cfg.size ? cfg.size / Math.max(dim.x, dim.y, dim.z, 1e-6) : 1) * (cfg.scale ?? 1)
  inner.scale.setScalar(k)
  box.setFromObject(inner)
  const c = box.getCenter(new THREE.Vector3())
  inner.position.set(-c.x, -box.min.y, -c.z)
  if (cfg.offset) inner.position.add(new THREE.Vector3(...cfg.offset))

  // Glow: every material gets its own copy, so hovering one exhibit never lights another.
  const glowColor = new THREE.Color(cfg.hover?.glowColor ?? 0xffffff)
  const glowing: { m: THREE.MeshStandardMaterial; color: THREE.Color; intensity: number }[] = []
  scene.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return
    o.castShadow = o.receiveShadow = true
    if (!cfg.hover?.glow) return
    const mats = (Array.isArray(o.material) ? o.material : [o.material]).map((m: THREE.Material) => m.clone())
    o.material = Array.isArray(o.material) ? mats : mats[0]!
    for (const m of mats) if (m instanceof THREE.MeshStandardMaterial) glowing.push({ m, color: m.emissive.clone(), intensity: m.emissiveIntensity })
  })

  const mixer = clips.length ? new THREE.AnimationMixer(scene) : null
  const clip = (name?: string) => {
    if (!name || !mixer) return null
    const found = THREE.AnimationClip.findByName(clips, name)
    if (!found) console.warn(`[assets] ${cfg.src}: no clip named "${name}" (clips: ${clips.map((c) => c.name).join(', ') || 'none'})`)
    return found ? mixer.clipAction(found) : null
  }
  clip(cfg.idle)?.play()
  const hover = clip(cfg.hover?.clip)
  if (hover) {
    hover.setLoop(THREE.LoopOnce, 1)
    hover.clampWhenFinished = true
  }

  let last = 0
  let was = false
  let glow = 0
  return {
    object: fit,
    update(t, active) {
      const dt = Math.min(0.1, Math.max(0, t - last))
      last = t
      if (hover && active !== was) {
        hover.paused = false
        hover.timeScale = active ? 1 : -1
        if (active && !hover.isRunning()) hover.play()
      }
      was = active
      mixer?.update(dt)
      if (glowing.length) {
        glow += ((active ? cfg.hover!.glow! : 0) - glow) * Math.min(1, dt * 6)
        for (const g of glowing) {
          g.m.emissive.copy(g.color).lerp(glowColor, glow)
          g.m.emissiveIntensity = Math.max(g.intensity, glow)
        }
      }
    },
  }
}
