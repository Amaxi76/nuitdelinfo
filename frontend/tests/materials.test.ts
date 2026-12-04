import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { M, drawnTex, fbm, flutedMarble, hash, pixelTex, worldUV } from '~/museum/materials'

describe('Procedural materials & noise (materials.ts)', () => {
  it('computes deterministic hash values in [0, 1)', () => {
    const a = hash(3, 7, 11)
    const b = hash(3, 7, 11)
    const c = hash(4, 7, 11)
    expect(a).toBe(b)
    expect(a).not.toBe(c)
    expect(a).toBeGreaterThanOrEqual(0)
    expect(a).toBeLessThan(1)
  })

  it('computes periodic seamless fbm values in [0, 1]', () => {
    const v0 = fbm(0, 0.25, 4, 1)
    const v1 = fbm(1, 0.25, 4, 1)
    expect(v0).toBeCloseTo(v1, 6)
    expect(v0).toBeGreaterThanOrEqual(0)
    expect(v0).toBeLessThanOrEqual(1)
  })

  it('projects world-scale UVs onto box geometry faces', () => {
    const geo = worldUV(new THREE.BoxGeometry(4, 2, 6), 2)
    const uv = geo.attributes.uv
    expect(uv).toBeDefined()
    expect(uv!.count).toBe(geo.attributes.position!.count)
    for (let i = 0; i < uv!.count; i++) {
      expect(Number.isFinite(uv!.getX(i))).toBe(true)
      expect(Number.isFinite(uv!.getY(i))).toBe(true)
    }
  })

  it('builds and caches every procedural material type in M', () => {
    const marble1 = M.marble()
    const marble2 = M.marble()
    expect(marble1).toBe(marble2)
    expect(marble1).toBeInstanceOf(THREE.MeshStandardMaterial)

    expect(M.floor()).toBeInstanceOf(THREE.MeshStandardMaterial)
    expect(M.stone()).toBeInstanceOf(THREE.MeshStandardMaterial)
    expect(M.plaster(0xd9c9a8)).toBeInstanceOf(THREE.MeshStandardMaterial)
    expect(M.brushed(0x7b7f85)).toBeInstanceOf(THREE.MeshStandardMaterial)
    expect(M.glass()).toBeInstanceOf(THREE.MeshStandardMaterial)
    expect(M.wood()).toBeInstanceOf(THREE.MeshStandardMaterial)
    expect(M.velvet(0x8a0d16)).toBeInstanceOf(THREE.MeshPhysicalMaterial)
    expect(M.tiles(0x2f7f9a, 0x1d4f60)).toBeInstanceOf(THREE.MeshStandardMaterial)
    expect(M.ceramic()).toBeInstanceOf(THREE.MeshStandardMaterial)
    expect(M.matte(0x222222)).toBeInstanceOf(THREE.MeshStandardMaterial)
    expect(M.paint(0xd9a514)).toBeInstanceOf(THREE.MeshPhysicalMaterial)
    expect(M.pvc(0xee4488)).toBeInstanceOf(THREE.MeshPhysicalMaterial)
    expect(M.light(0xffffff, 2)).toBeInstanceOf(THREE.MeshStandardMaterial)
    expect(flutedMarble()).toBeInstanceOf(THREE.MeshStandardMaterial)
  })

  it('enforces a minimum metal roughness floor of 0.15', () => {
    const mirrorAttempt = M.metal(0xffffff, 0.02) as THREE.MeshStandardMaterial
    expect(mirrorAttempt.roughness).toBe(0.15)
    expect(mirrorAttempt.metalness).toBe(1)

    const roughMetal = M.metal(0x888888, 0.4) as THREE.MeshStandardMaterial
    expect(roughMetal.roughness).toBe(0.4)
  })

  it('caches drawnTex and pixelTex textures by key', () => {
    let calls = 0
    const t1 = drawnTex('test-drawn-key', 32, (g, s) => {
      calls++
      g.fillStyle = '#fff'
      g.fillRect(0, 0, s, s)
    })
    const t2 = drawnTex('test-drawn-key', 32, () => {
      calls++
    })
    expect(t1).toBe(t2)
    expect(calls).toBe(1)

    const p1 = pixelTex('test-pixel-key', 16, () => [128, 64, 32])
    const p2 = pixelTex('test-pixel-key', 16, () => [0, 0, 0])
    expect(p1).toBe(p2)
    expect(p1.wrapS).toBe(THREE.RepeatWrapping)
  })
})
