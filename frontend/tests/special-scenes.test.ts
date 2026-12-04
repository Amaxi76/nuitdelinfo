import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { cookies } from '~/data/cookies'
import { rooms } from '~/data/rooms'
import { buildCookieLabScene } from '~/museum/cookieLabScene'
import {
  buildMemeArcadeScene,
  computeCardStyle,
  computeSlotStyle,
  playMemeJingle,
  wrapCarouselIndex,
} from '~/museum/memeArcadeScene'
import { buildToiletRoomScene } from '~/museum/toiletRoomScene'

describe('Special exhibition 3D scenes (CookieLab & ToiletRoom)', () => {
  it('builds and animates the CookieLab 3D factory scene', () => {
    const cookieRoom = rooms.find((r) => r.cookieLab) ?? rooms[0]!
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(65, 16 / 9, 0.1, 100)

    const { portal, live, dress, update } = buildCookieLabScene(scene, camera, cookieRoom)
    expect(portal.userData.pick).toBe('exit')
    expect(live).toHaveLength(cookies.length)

    // Exercise idle, hovered, and flipped states + dress swap
    update(0.1, 0.016, null, null)
    update(0.6, 0.05, null, live[0]!.c)
    update(1.2, 0.05, live[0]!.c, live[0]!.c)
    const replacement = { object: new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.2), new THREE.MeshStandardMaterial()) }
    dress(live[0]!, replacement)
    expect(live[0]!.plate).not.toBeNull()
  })

  it('builds and animates the ToiletRoom rotunda scene', () => {
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(65, 16 / 9, 0.1, 100)

    const { holder, door, swapModel, update } = buildToiletRoomScene(scene, camera)
    expect(holder.userData.pick).toBe('piece')
    expect(door.userData.pick).toBe('exit')

    update(0.2, 0.05, 0, false)
    update(1.0, 0.05, Math.PI, true)
    const alt = { object: new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshStandardMaterial()) }
    swapModel(alt)
    expect(holder.children).toContain(alt.object)
  })

  it('builds and animates the MemeArcade synthwave scene, carousel styles, and 8-bit jingle', () => {
    expect(wrapCarouselIndex(-1, 10)).toBe(9)
    expect(wrapCarouselIndex(12, 10)).toBe(2)

    expect(computeSlotStyle(0).zIndex).toBe(10)
    expect(computeSlotStyle(3).visibility).toBe('hidden')
    expect(computeCardStyle(15, 180, true).transition).toBe('none')
    expect(computeCardStyle(0, 0, false).transition).toBeUndefined()

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(65, 16 / 9, 0.1, 100)
    const { grid, rgb, update } = buildMemeArcadeScene(scene, camera)
    update(0.5, 0.05, '#ff4fd8')
    update(1.2, 0.05, '#2ad4ff')
    expect(grid.position.z).toBeGreaterThanOrEqual(0)
    expect(rgb.intensity).toBeGreaterThan(0)

    let stopped = 0
    const mockCtx = {
      currentTime: 0,
      destination: {},
      resume: () => Promise.resolve(),
      createGain: () => ({
        gain: { setValueAtTime: () => {}, linearRampToValueAtTime: () => {} },
        connect: () => ({}),
        disconnect: () => {},
      }),
      createOscillator: () => ({
        type: 'sine',
        frequency: { setValueAtTime: () => {} },
        connect: (target: unknown) => target,
        start: () => {},
        stop: () => {
          stopped++
        },
      }),
    } as unknown as AudioContext

    const stop = playMemeJingle(mockCtx, 2)
    stop()
    expect(stopped).toBe(2)
  })
})
