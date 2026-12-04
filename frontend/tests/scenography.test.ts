import * as THREE from 'three'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { garageDoor, redCarpet } from '~/museum/garage'
import { LIGHTING } from '~/museum/lighting'
import { M } from '~/museum/materials'
import { navArrows } from '~/museum/navArrows'
import { FX, plaque, presentation, wallFrame } from '~/museum/scenography'

describe('Lighting, scenography, garage exit & navigation arrows', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('keeps backlight and textGlow safely below bloom threshold', () => {
    expect(LIGHTING.backlight).toBeLessThan(LIGHTING.bloom.threshold)
    expect(LIGHTING.textGlow).toBeLessThan(LIGHTING.bloom.threshold)
    expect(LIGHTING.exposure).toBeGreaterThan(0)
  })

  it('computes orthonormal wall frames for left, front, and right walls', () => {
    for (const w of [0, 1, 2]) {
      const f = wallFrame(w)
      expect(f.fwd.length()).toBeCloseTo(1, 5)
      expect(f.right.length()).toBeCloseTo(1, 5)
      expect(f.fwd.dot(f.right)).toBeCloseTo(0, 5)
    }
    expect(wallFrame(1).fwd.z).toBeCloseTo(-1, 5)
  })

  it('creates presentation shadow/halo discs and updates opacity with height and hover', () => {
    const classicPres = presentation(FX.classic, 0.8)
    expect(classicPres.object.children).toHaveLength(0)
    classicPres.update(0.1, false)

    const objPres = presentation(FX.object, 1.0)
    expect(objPres.object.children).toHaveLength(2)
    objPres.update(0.1, false)
    const shadowMesh = objPres.object.children[0] as THREE.Mesh
    const haloMesh = objPres.object.children[1] as THREE.Mesh
    const lowOpacity = (shadowMesh.material as THREE.MeshBasicMaterial).opacity
    const idleHalo = (haloMesh.material as THREE.MeshBasicMaterial).opacity

    objPres.update(2.0, true)
    expect((shadowMesh.material as THREE.MeshBasicMaterial).opacity).toBeLessThan(lowOpacity)
    expect((haloMesh.material as THREE.MeshBasicMaterial).opacity).toBeGreaterThan(idleHalo)
  })

  it('builds a lectern plaque angled towards the visitor', () => {
    const p = plaque('Toyota Yaris', { fg: '#fff', bg: '#111' }, M.brushed(0x2a2c30))
    expect(p.children).toHaveLength(3)
  })

  it('builds and animates the industrial garageDoor exit until completion', () => {
    vi.useFakeTimers()
    const door = garageDoor('SORTIE')
    expect(door.object).toBeInstanceOf(THREE.Group)

    const done = vi.fn()
    door.update(0.5)
    expect(done).not.toHaveBeenCalled()

    door.open(done)
    door.open(done) // idempotent while opening
    door.update(0.7)
    expect(done).not.toHaveBeenCalled()
    door.update(0.8)
    expect(done).toHaveBeenCalledTimes(1)

    // Subsequent timeout or updates must not re-fire done
    vi.advanceTimersByTime(3000)
    door.update(0.5)
    expect(done).toHaveBeenCalledTimes(1)
  })

  it('triggers garageDoor fallback timeout when update loop is throttled', () => {
    vi.useFakeTimers()
    const door = garageDoor()
    const done = vi.fn()
    door.open(done)
    vi.advanceTimersByTime(2200)
    expect(done).toHaveBeenCalledTimes(1)
  })

  it('builds a redCarpet with velvet ropes and stanchions', () => {
    const carpet = redCarpet(6, 2.4)
    expect(carpet).toBeInstanceOf(THREE.Group)
    expect(carpet.children.length).toBeGreaterThan(10)
  })

  it('builds, labels, presses, and updates 3D camera navArrows', () => {
    const camera = new THREE.PerspectiveCamera(65, 16 / 9, 0.1, 100)
    const nav = navArrows(camera, 0xc9a24a)
    expect(nav.objects).toHaveLength(2)
    expect(camera.children).toHaveLength(2)

    nav.label('Mur gauche', 'Mur droit')
    nav.label('Sortie', 'Entrée') // triggers disposal of previous label meshes
    nav.press(-1)
    nav.update(0.1, -1)
    nav.update(0.1, 1)
    nav.update(0.5, 0)

    for (const obj of nav.objects) {
      expect(Number.isFinite(obj.position.x)).toBe(true)
      expect(obj.scale.x).toBeGreaterThan(0)
    }
  })
})
