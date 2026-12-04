import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { rooms } from '~/data/rooms'
import { FX } from '~/museum/scenography'
import { stages } from '~/museum/stages'
import { SPORT_DOOR_OPENING } from '~/museum/sportProps'

describe('Room interior stages (stages/classic.ts & stages/sportGallery.ts)', () => {
  const sportsRoom = rooms.find((r) => r.id === 'sports')!

  it('builds the classic stage and marble pedestal stand', () => {
    const scene = new THREE.Scene()
    stages.classic.build(scene, sportsRoom)
    expect(scene.children.length).toBeGreaterThan(4)
    expect(stages.classic.fx('plinth')).toEqual(FX.classic)

    const stand = stages.classic.stand('plinth', 0.6, sportsRoom)
    expect(stand.top).toBe(1)
    expect(stand.object.children.length).toBeGreaterThan(0)
  })

  it('builds the sportGallery stage, stands, fx, and custom exit door', () => {
    const scene = new THREE.Scene()
    const tick = stages.sportGallery.build(scene, sportsRoom)
    expect(scene.children.length).toBeGreaterThan(10)
    if (tick) {
      expect(() => tick(0)).not.toThrow()
      expect(() => tick(1.2)).not.toThrow()
    }

    expect(stages.sportGallery.fx('none').light).toBeGreaterThan(0)
    const standNone = stages.sportGallery.stand('none', 1, sportsRoom)
    expect(standNone.top).toBe(0)
    const standPlinth = stages.sportGallery.stand('plinth', 1, sportsRoom)
    expect(standPlinth.object).toBeInstanceOf(THREE.Object3D)

    if (stages.sportGallery.exitDoor) {
      const door = stages.sportGallery.exitDoor(sportsRoom)
      expect(door.object).toBeInstanceOf(THREE.Object3D)
      let opened = false
      door.open(() => {
        opened = true
      })
      door.update(0.5)
      door.update(2.0)
      expect(opened).toBe(true)
    }
  })

  // Regression: the leaves used to swing ~1.25 m through the wall behind the door.
  it('opens the sport exit door inside its recess, never through the wall', () => {
    const door = stages.sportGallery.exitDoor!(sportsRoom)
    door.open(() => {})
    for (let i = 0; i < 20; i++) door.update(0.1)
    door.object.updateMatrixWorld(true)
    const half = SPORT_DOOR_OPENING.w / 2 + 0.03
    const box = new THREE.Box3()
    door.object.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return
      box.setFromObject(o)
      if (box.min.z >= -0.05) return // in front of (or set into) the wall plane: frame, sill, sign
      expect(box.min.x).toBeGreaterThanOrEqual(-half)
      expect(box.max.x).toBeLessThanOrEqual(half)
      expect(box.min.z).toBeGreaterThanOrEqual(-1.61)
    })
  })

  it('opens the sport room wall behind the exit door so the recess is reachable', () => {
    const scene = new THREE.Scene()
    stages.sportGallery.build(scene, sportsRoom)
    const R = stages.sportGallery.size
    const half = (SPORT_DOOR_OPENING.w * stages.sportGallery.doorScale) / 2
    const top = SPORT_DOOR_OPENING.h * stages.sportGallery.doorScale
    const box = new THREE.Box3()
    for (const o of scene.children) {
      if (!(o instanceof THREE.Mesh)) continue
      const mats = Array.isArray(o.material) ? o.material : [o.material]
      box.setFromObject(o)
      const blocksOpening = box.max.z > R / 2 - 0.05 && box.min.x < half && box.max.x > -half && box.min.y < top
      const wholeWall = mats.every((m) => m.visible) && box.max.z >= R / 2
      expect(blocksOpening && wholeWall).toBe(false)
    }
  })
})
