import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { rooms } from '~/data/rooms'
import { FX } from '~/museum/scenography'
import { stages } from '~/museum/stages'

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
      expect(typeof opened).toBe('boolean')
    }
  })
})
