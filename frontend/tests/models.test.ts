import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { buildModel, cookieMesh, die, type ModelKind } from '~/museum/models'

const allKinds = Object.keys(buildModel) as ModelKind[]

describe('3D exhibit models & vehicles (models.ts & vehicles.ts)', () => {
  it('registers all expected exhibit and vehicle model builders', () => {
    expect(allKinds.length).toBeGreaterThanOrEqual(28)
    for (const kind of allKinds) {
      expect(buildModel[kind]).toBeTypeOf('function')
    }
  })

  it.each(allKinds)('builds and animates model "%s" with finite geometry', (kind) => {
    const model = buildModel[kind]()
    expect(model.object).toBeInstanceOf(THREE.Object3D)

    let meshCount = 0
    model.object.traverse((obj) => {
      if (obj instanceof THREE.Mesh) meshCount++
    })
    expect(meshCount).toBeGreaterThan(0)

    if (model.update) {
      for (const active of [false, true]) {
        for (const t of [0, 0.5, 1.5, 3.0]) {
          expect(() => model.update!(t, active)).not.toThrow()
        }
      }
    }

    const bounds = new THREE.Box3().setFromObject(model.object)
    expect(bounds.isEmpty()).toBe(false)
    expect(Number.isFinite(bounds.min.x)).toBe(true)
    expect(Number.isFinite(bounds.max.y)).toBe(true)
  })

  it('builds standalone reusable cookieMesh and die primitives', () => {
    const cookie = cookieMesh(0.4, 7)
    expect(cookie.children.length).toBeGreaterThan(1)

    const d = die(0.3)
    expect(d).toBeInstanceOf(THREE.Group)
    expect(d.children.length).toBeGreaterThan(6)
  })
})
