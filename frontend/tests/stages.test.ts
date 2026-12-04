import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { rooms } from '~/data/rooms'
import { FX, type StandKind } from '~/museum/scenography'
import { stages } from '~/museum/stages'

describe('Room interior stages (stages/classic.ts & stages/showroom.ts)', () => {
  const sportsRoom = rooms.find((r) => r.id === 'sports')!
  const autoRoom = rooms.find((r) => r.stage === 'showroom') ?? rooms[0]!

  it('builds the classic stage and marble pedestal stand', () => {
    const scene = new THREE.Scene()
    stages.classic.build(scene, sportsRoom)
    expect(scene.children.length).toBeGreaterThan(4)
    expect(stages.classic.fx('plinth')).toEqual(FX.classic)

    const stand = stages.classic.stand('plinth', 0.6, sportsRoom)
    expect(stand.top).toBe(1)
    expect(stand.object.children.length).toBeGreaterThan(0)
  })

  it('builds the showroom stage, plaque style, and all stand variants', () => {
    const scene = new THREE.Scene()
    stages.showroom.build(scene, autoRoom)
    expect(scene.children.length).toBeGreaterThan(10)
    expect(scene.background).toBeInstanceOf(THREE.Color)

    const plaqueConfig = stages.showroom.plaque
    expect(plaqueConfig).toBeDefined()
    expect(plaqueConfig!.post).toBeInstanceOf(THREE.Material)

    expect(stages.showroom.fx('plinth').halo).toBe(0xdfeaff)
    expect(stages.showroom.fx('platform')).toEqual(FX.vehicle)

    const kinds: StandKind[] = ['none', 'plinth', 'platform', 'paddock', 'pool']
    for (const kind of kinds) {
      const stand = stages.showroom.stand(kind, 2.2, autoRoom)
      expect(stand.object).toBeInstanceOf(THREE.Object3D)
      expect(stand.top).toBeGreaterThanOrEqual(0)
      if (kind === 'pool') {
        expect(stand.update).toBeTypeOf('function')
        expect(() => stand.update!(0)).not.toThrow()
        expect(() => stand.update!(1.5)).not.toThrow()
      }
    }
  })
})
