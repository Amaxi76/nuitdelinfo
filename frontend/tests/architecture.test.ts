import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { box, column, cyl, hallShell, marble, pediment, sign } from '~/museum/architecture'
import { LIGHTING } from '~/museum/lighting'
import { M } from '~/museum/materials'

describe('Greek museum architecture primitives (architecture.ts)', () => {
  it('builds positioned boxes, cylinders, and pediments with UVs', () => {
    const mat = marble()
    const b = box(2, 3, 4, mat, 1, 2, 3)
    expect(b.position.toArray()).toEqual([1, 2, 3])
    expect(b.geometry.attributes.uv).toBeDefined()

    const c = cyl(0.5, 0.6, 2, mat, -1, 1, 0, 16)
    expect(c.position.toArray()).toEqual([-1, 1, 0])

    const p = pediment(6, 2, 0.8, mat)
    expect(p).toBeInstanceOf(THREE.Mesh)
    expect(p.geometry.attributes.normal).toBeDefined()
  })

  it('builds a Doric column with plinth, shaft, capital, and abacus', () => {
    const col = column(6, 0.4)
    expect(col).toBeInstanceOf(THREE.Group)
    expect(col.children).toHaveLength(6)
    const bounds = new THREE.Box3().setFromObject(col)
    expect(bounds.min.y).toBeCloseTo(0, 3)
    expect(bounds.max.y).toBeCloseTo(6, 3)
  })

  it('creates text signs with decal, framed plate, carved shadow, metal, and capped glow', () => {
    const decal = sign('AGORA\nEXPOSITION PERMANENTE LONGUE', 4, 0.8)
    const decalMat = decal.material as THREE.MeshStandardMaterial
    expect(decalMat.transparent).toBe(true)
    expect(decal.userData.noCast).toBe(true)
    expect(decalMat.emissiveIntensity).toBe(0)

    const plate = sign('SALLE', 2, 0.5, {
      bg: '#15171b',
      border: '#c9a24a',
      fg: '#ffffff',
      shadow: true,
      metal: true,
      glow: 2.5,
    })
    const plateMat = plate.material as THREE.MeshStandardMaterial
    expect(plateMat.transparent).toBe(false)
    expect(plate.userData.noCast).toBe(false)
    expect(plateMat.metalness).toBe(0.35)
    expect(plateMat.emissiveIntensity).toBe(LIGHTING.textGlow)
  })

  it('creates an interior hallShell with BackSide materials and no shadow casting', () => {
    const shell = hallShell(10, 4, 12, M.plaster(0xd9c9a8), M.floor())
    expect(shell.position.y).toBe(2)
    expect(shell.userData.noCast).toBe(true)
    const mats = shell.material as THREE.Material[]
    expect(mats).toHaveLength(6)
    for (const m of mats) {
      expect(m.side).toBe(THREE.BackSide)
    }
  })
})
