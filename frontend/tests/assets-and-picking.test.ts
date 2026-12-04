import * as THREE from 'three'
import { describe, expect, it, vi } from 'vitest'

function makeSampleScene() {
  const group = new THREE.Group()
  const singleMat = new THREE.MeshStandardMaterial({ color: 0x336699 })
  const mesh1 = new THREE.Mesh(new THREE.BoxGeometry(2, 4, 2), singleMat)
  mesh1.position.set(1, 3, -1)
  const multiMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), [
    new THREE.MeshStandardMaterial({ color: 0x222222 }),
    new THREE.MeshBasicMaterial({ color: 0x444444 }),
  ])
  group.add(mesh1, multiMesh)
  return group
}

const idleClip = new THREE.AnimationClip('Idle', 1, [new THREE.NumberKeyframeTrack('.position[y]', [0, 1], [0, 0.5])])
const hoverClip = new THREE.AnimationClip('Hover', 1, [new THREE.NumberKeyframeTrack('.rotation[y]', [0, 1], [0, 1])])

vi.mock('three/examples/jsm/loaders/GLTFLoader.js', () => ({
  GLTFLoader: class {
    setMeshoptDecoder() {
      return this
    }
    async loadAsync() {
      return { scene: makeSampleScene(), animations: [idleClip, hoverClip] }
    }
  },
}))

vi.mock('three/examples/jsm/loaders/FBXLoader.js', () => ({
  FBXLoader: class {
    async loadAsync() {
      const scene = makeSampleScene()
      scene.animations = [idleClip]
      return scene
    }
  },
}))

import { loadAsset } from '~/museum/assets'
import { pickAt } from '~/composables/useScene'

describe('External 3D asset loader (assets.ts) & raycast picking (useScene.ts)', () => {
  it('loads, scales, centres, animates, and glows a GLB asset', async () => {
    const model = await loadAsset({
      src: '/models/demo/demo.glb',
      size: 2,
      scale: 1.5,
      rotation: [0, 90, 0],
      offset: [0, 0.1, 0],
      idle: 'Idle',
      hover: { clip: 'Hover', glow: 0.4, glowColor: 0xffddaa },
    })

    expect(model.object).toBeInstanceOf(THREE.Group)
    const box = new THREE.Box3().setFromObject(model.object)
    expect(box.min.y).toBeCloseTo(0.1, 1)

    model.update!(0.1, false)
    model.update!(0.2, true)
    model.update!(0.35, true)
    model.update!(0.5, false)
  })

  it('loads an FBX asset and warns cleanly when a requested clip is missing', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const model = await loadAsset({
      src: '/models/demo/demo.fbx',
      idle: 'NonExistentClip',
    })
    expect(model.object).toBeInstanceOf(THREE.Group)
    expect(warnSpy).toHaveBeenCalledTimes(1)
    model.update!(0.1, false)
    warnSpy.mockRestore()
  })

  it('picks ancestor userData.pick via raycasting and returns null on miss', () => {
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100)
    camera.position.set(0, 0, 5)
    camera.lookAt(0, 0, 0)
    camera.updateMatrixWorld()
    camera.updateProjectionMatrix()

    const parent = new THREE.Group()
    parent.userData.pick = 'exhibit-1'
    const child = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshBasicMaterial())
    parent.add(child)
    parent.updateMatrixWorld(true)

    const makeEvent = (clientX: number, clientY: number) =>
      ({
        clientX,
        clientY,
        currentTarget: {
          getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }),
        },
      }) as unknown as MouseEvent

    expect(pickAt<string>(makeEvent(50, 50), camera, [parent])).toBe('exhibit-1')
    expect(pickAt<string>(makeEvent(2, 2), camera, [parent])).toBeNull()
  })
})
