import * as THREE from 'three'

export interface SceneCtx {
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  canvas: HTMLCanvasElement
}

// Shared three.js plumbing for every space: renderer, resize, render loop, disposal on unmount.
// setup() builds the scene and returns the per-frame tick.
export function useScene(host: Ref<HTMLElement | undefined>, setup: (ctx: SceneCtx) => (t: number, dt: number) => void) {
  let cleanup = () => {}
  onMounted(() => {
    const el = host.value!
    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    el.appendChild(renderer.domElement)
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(65, 1, 0.1, 300)
    const tick = setup({ scene, camera, canvas: renderer.domElement })

    const resize = () => {
      renderer.setSize(el.clientWidth, el.clientHeight)
      camera.aspect = el.clientWidth / el.clientHeight
      // Keep at least ~80° horizontal view so narrow screens still see the whole wall.
      camera.fov = Math.max(65, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(40)) / camera.aspect)))
      camera.updateProjectionMatrix()
    }
    const ro = new ResizeObserver(resize)
    ro.observe(el)
    resize()

    const clock = new THREE.Clock()
    renderer.setAnimationLoop(() => {
      tick(clock.elapsedTime, Math.min(clock.getDelta(), 0.1))
      renderer.render(scene, camera)
    })

    cleanup = () => {
      renderer.setAnimationLoop(null)
      ro.disconnect()
      scene.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return
        o.geometry.dispose()
        for (const m of ([] as THREE.Material[]).concat(o.material)) {
          ;(m as THREE.MeshStandardMaterial).map?.dispose()
          m.dispose()
        }
      })
      renderer.dispose()
      renderer.domElement.remove()
    }
  })
  onBeforeUnmount(() => cleanup())
}

const ray = new THREE.Raycaster()
const ndc = new THREE.Vector2()

// Returns userData.pick of the nearest picked ancestor under the pointer, or null.
export function pickAt<T>(e: MouseEvent, camera: THREE.Camera, objects: THREE.Object3D[]): T | null {
  const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
  ray.setFromCamera(ndc, camera)
  let o: THREE.Object3D | null = ray.intersectObjects(objects, true)[0]?.object ?? null
  while (o && o.userData.pick === undefined) o = o.parent
  return (o?.userData.pick as T) ?? null
}
