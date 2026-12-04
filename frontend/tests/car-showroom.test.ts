import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { rooms } from '~/data/rooms'
import { buildCarShowroomScene, swapX } from '~/museum/carShowroomScene'

describe('Car showroom (carShowroomScene.ts)', () => {
  const room = rooms.find((r) => r.carShowroom)!
  const cars = room.walls!.flatMap((w) => w.exhibits.map((exhibit) => ({ exhibit, category: w.title })))

  it('holds only cars with a TV sheet, without the old 2011 F1', () => {
    expect(cars.length).toBeGreaterThan(1)
    for (const { exhibit } of cars) expect(exhibit.car?.specs.length).toBeGreaterThan(0)
    const ids = cars.map((c) => c.exhibit.id)
    expect(ids).not.toContain('f1-2011')
    for (const kept of ['delorean', 'mclaren-mp4-21', 'voiture-volante', 'amphibie', 'supra-gr']) expect(ids).toContain(kept)
  })

  it('slides cars horizontally: the leaving one out to one side, the next one in from the other', () => {
    expect(swapX(0, 1, true)).toBe(-0)
    expect(swapX(1, 1, true)).toBeLessThan(-10)
    expect(swapX(0, 1, false)).toBeGreaterThan(10)
    expect(swapX(1, 1, false)).toBe(0)
    expect(swapX(1, -1, true)).toBeGreaterThan(10)
    // Mid-swap both cars are off stage: never on top of each other.
    expect(Math.abs(swapX(0.5, 1, true))).toBeGreaterThan(9)
    expect(Math.abs(swapX(0.5, 1, false))).toBeGreaterThan(9)
  })

  it('builds the scene, swaps cars and opens the garage door', () => {
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(65, 16 / 9, 0.1, 100)
    const s = buildCarShowroomScene(scene, camera, cars)
    expect(s.door.object.userData.pick).toBe('exit')
    expect(s.pickables).toHaveLength(cars.length + 3) // door, exit sign, TV
    expect(s.show(1, 1)).toBe(true)
    expect(s.show(2, 1)).toBe(false) // refused while the first swap runs
    for (let t = 0; t < 2; t += 0.1) s.update(t, 0.1, 1, false)
    expect(s.show(2, 1)).toBe(true)
    let left = false
    s.door.open(() => (left = true))
    for (let t = 0; t < 2; t += 0.1) s.update(t, 0.1, null, true)
    expect(left).toBe(true)
  })

  it('lets the visitor turn only the car on show, pausing its auto-turn while held', () => {
    const scene = new THREE.Scene()
    const s = buildCarShowroomScene(scene, new THREE.PerspectiveCamera(), cars)
    const car = s.pickables[3]! // holders follow the door, exit sign and TV
    expect(s.grab(1)).toBe(false) // not on show
    expect(s.grab(0)).toBe(true)
    s.update(0, 0, null, false)
    const before = car.rotation.y
    s.update(1, 1, null, false) // held: no auto-turn
    expect(car.rotation.y).toBe(before)
    s.turn(Math.PI)
    s.update(1, 0, null, false)
    expect(car.rotation.y).toBeCloseTo(before + Math.PI)
    s.grab(null)
    s.turn(1) // released: ignored
    s.update(2, 1, null, false)
    expect(car.rotation.y).toBeCloseTo(before + Math.PI + 0.12) // auto-turn resumes
    expect(s.show(1, 1)).toBe(true)
    expect(s.grab(1)).toBe(false) // refused mid-swap
  })
})
