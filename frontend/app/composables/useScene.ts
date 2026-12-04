import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { LIGHTING } from '~/museum/lighting'

export interface SceneCtx {
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  canvas: HTMLCanvasElement
}

// Final look, applied after tone mapping: warm cinematic grade, gentle contrast, light vignette.
const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    saturation: { value: LIGHTING.grade.saturation },
    contrast: { value: LIGHTING.grade.contrast },
    tint: { value: new THREE.Vector3(1.02, 1.0, 0.97) },
    vignette: { value: LIGHTING.grade.vignette },
  },
  vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse; uniform float saturation, contrast, vignette; uniform vec3 tint; varying vec2 vUv;
    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb * tint;
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, saturation);
      c = (c - 0.5) * contrast + 0.5;
      c *= 1.0 - vignette * smoothstep(0.4, 0.95, distance(vUv, vec2(0.5)) * 1.2);
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }`,
}

// Shared three.js plumbing for every space: physically based renderer, soft shadows, reflection environment,
// post-processing (AO, bloom, depth of field, grade, vignette), resize, render loop, disposal on unmount.
// setup() builds the scene and returns the per-frame tick.
export function useScene(
  host: Ref<HTMLElement | undefined>,
  setup: (ctx: SceneCtx) => (t: number, dt: number) => void,
  look: { toneMapping?: THREE.ToneMapping; exposure?: number } = {}, // per-space override of LIGHTING
) {
  let cleanup = () => {}
  onMounted(() => {
    const el = host.value!
    const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)) // post-processing cost grows with pixels
    renderer.toneMapping = look.toneMapping ?? LIGHTING.toneMapping
    renderer.toneMappingExposure = look.exposure ?? LIGHTING.exposure
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    el.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const pmrem = new THREE.PMREMGenerator(renderer)
    // RoomEnvironment's area lights run 17–100× brighter than its walls: every glossy surface (glass, chrome,
    // polished marble) would mirror them as white "lights behind the door". Capping them gives soft, even reflections.
    const room = new RoomEnvironment()
    room.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.MeshLambertMaterial | undefined
      if (m && m.emissiveIntensity > LIGHTING.envPeak) m.emissiveIntensity = LIGHTING.envPeak
    })
    const envTarget = pmrem.fromScene(room, 0.04)
    scene.environment = envTarget.texture // soft image-based light + reflections for metal, glass, polished stone
    scene.environmentIntensity = LIGHTING.env.room
    const camera = new THREE.PerspectiveCamera(65, 1, 0.1, 400)
    const tick = setup({ scene, camera, canvas: renderer.domElement })

    // Every mesh casts and receives soft shadows, except shells seen from inside (they would block the light),
    // light sources themselves, and anything under a userData.dynamic group (it moves, so it can't be in a baked map).
    scene.traverse((o) => {
      if (o.parent?.userData.dynamic) o.userData.dynamic = true
      if (o instanceof THREE.Mesh) {
        const lamp = (o.material as THREE.MeshStandardMaterial).emissiveIntensity > LIGHTING.bloom.threshold
        o.castShadow = !o.userData.noCast && !o.userData.dynamic && !lamp
        o.receiveShadow = true
      }
      // Static lights render their shadow map once (scene is built, nothing static moves afterwards).
      // Lights lighting moving things set userData.dynamicShadow to keep updating every frame.
      if (o instanceof THREE.Light && o.shadow && o.castShadow && !o.userData.dynamicShadow) {
        o.shadow.autoUpdate = false
        o.shadow.needsUpdate = true
      }
    })

    const composer = new EffectComposer(renderer)
    composer.addPass(new RenderPass(scene, camera))
    const ao = new GTAOPass(scene, camera)
    ao.blendIntensity = LIGHTING.ao.blend
    ao.updateGtaoMaterial({ radius: LIGHTING.ao.radius, distanceExponent: 1.5, thickness: 1, scale: 1, samples: 12 })
    composer.addPass(ao)
    const { strength, radius, threshold } = LIGHTING.bloom
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), strength, radius, threshold))
    const dof = new BokehPass(scene, camera, { focus: 10, aperture: 0.00012, maxblur: 0.006 })
    composer.addPass(dof)
    composer.addPass(new OutputPass())
    composer.addPass(new ShaderPass(GradeShader))

    const resize = () => {
      const w = el.clientWidth
      const h = el.clientHeight
      renderer.setSize(w, h)
      composer.setPixelRatio(renderer.getPixelRatio())
      composer.setSize(w, h)
      camera.aspect = w / h
      // Keep at least ~80° horizontal view so narrow screens still see the whole wall.
      camera.fov = Math.max(60, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(40)) / camera.aspect)))
      camera.updateProjectionMatrix()
    }
    const ro = new ResizeObserver(resize)
    ro.observe(el)
    resize()

    // Auto-focus: depth of field focuses on whatever is at the centre of the screen.
    const ray = new THREE.Raycaster()
    const centre = new THREE.Vector2(0, 0)
    let focus = 10
    let frame = 0
    const timer = new THREE.Timer()
    renderer.setAnimationLoop((now) => {
      timer.update(now)
      tick(timer.getElapsed(), Math.min(timer.getDelta(), 0.1))
      if (frame++ % 8 === 0) {
        ray.setFromCamera(centre, camera)
        focus = ray.intersectObjects(scene.children, true)[0]?.distance ?? 30
      }
      const u = dof.uniforms as Record<string, THREE.IUniform>
      u.focus!.value += (focus - u.focus!.value) * 0.1
      composer.render()
    })

    cleanup = () => {
      renderer.setAnimationLoop(null)
      ro.disconnect()
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) o.geometry.dispose()
      })
      envTarget.dispose()
      pmrem.dispose()
      composer.dispose()
      renderer.dispose()
      renderer.forceContextLoss() // frees textures too; every page builds its own renderer
      renderer.domElement.remove()
    }
  })
  onBeforeUnmount(() => cleanup())
}

const pickRay = new THREE.Raycaster()
const ndc = new THREE.Vector2()

// Returns userData.pick of the nearest picked ancestor under the pointer, or null.
export function pickAt<T>(e: MouseEvent, camera: THREE.Camera, objects: THREE.Object3D[]): T | null {
  const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
  pickRay.setFromCamera(ndc, camera)
  let o: THREE.Object3D | null = pickRay.intersectObjects(objects, true)[0]?.object ?? null
  while (o && o.userData.pick === undefined) o = o.parent
  return (o?.userData.pick as T) ?? null
}
