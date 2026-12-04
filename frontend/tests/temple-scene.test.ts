import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { TEMPLE, buildTempleScene } from '~/museum/templeScene'

describe('Entrance temple scene', () => {
  it('builds a pickable door and animates idle and hovered states', () => {
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(65, 16 / 9, 0.1, 400)
    const { door, update } = buildTempleScene(scene)
    expect(door.userData.pick).toBe('door')
    expect(TEMPLE.TOP).toBeCloseTo(TEMPLE.STEPS * TEMPLE.RISE)

    // The door must be hit by a ray from the starting viewpoint aimed at it.
    camera.position.set(0, 1.7, 13)
    camera.updateMatrixWorld()
    const ray = new THREE.Raycaster(camera.position, new THREE.Vector3(0, TEMPLE.TOP + 3, TEMPLE.WALL).sub(camera.position).normalize())
    scene.updateMatrixWorld()
    expect(ray.intersectObject(door, true).length).toBeGreaterThan(0)

    update(0.5, 0, camera)
    update(1.5, 1, camera)
    const halo = scene.children.find((o) => o instanceof THREE.Mesh && (o.material as THREE.Material).blending === THREE.AdditiveBlending) as THREE.Mesh
    expect((halo.material as THREE.MeshBasicMaterial).opacity).toBeCloseTo(0.6)
  })
})
