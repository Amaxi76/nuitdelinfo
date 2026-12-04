import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { rooms } from '~/data/rooms'
import { facades, type FacadeKind } from '~/museum/facades'

const allKinds = Object.keys(facades) as FacadeKind[]

describe('Themed room entrance facades (facades.ts)', () => {
  it.each(allKinds)('builds facade "%s" with clickable door and finite animations', (kind) => {
    const room = rooms.find((r) => r.facade === kind)
    const title = room?.name ?? `Galerie ${kind} Moderne`
    const facade = facades[kind](title)

    expect(facade.group).toBeInstanceOf(THREE.Group)
    expect(facade.door).toBeInstanceOf(THREE.Object3D)
    expect(facade.group.children.length).toBeGreaterThan(0)

    if (facade.update) {
      for (const t of [0, 0.4, 1.2, 4.5]) {
        expect(() => facade.update!(t)).not.toThrow()
      }
    }

    const bounds = new THREE.Box3().setFromObject(facade.group)
    expect(bounds.isEmpty()).toBe(false)
    expect(Number.isFinite(bounds.max.y)).toBe(true)
  })

  it('handles single-word and multi-word room names cleanly', () => {
    const shortFacade = facades.sports('Sport')
    expect(shortFacade.group.children.length).toBeGreaterThan(0)

    const longFacade = facades.automobile('Grand Salon International Automobile Historique')
    expect(longFacade.group.children.length).toBeGreaterThan(0)
  })
})
