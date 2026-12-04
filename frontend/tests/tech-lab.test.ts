import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { rooms } from '~/data/rooms'
import { artefacts } from '~/data/techLab'
import { buildArtefact } from '~/museum/techArtefacts'
import { buildTechLabScene } from '~/museum/techLabScene'

describe('Salle 2 — Laboratoire High-Tech', () => {
  it('is the tech room, without the old wall exhibits', () => {
    const room = rooms.find((r) => r.id === 'technologies')!
    expect(room.techLab).toBe(true)
    expect(room.walls).toBeUndefined()
  })

  it('has 6 artefacts, each with a builder and a full sheet', () => {
    expect(artefacts).toHaveLength(6)
    for (const a of artefacts) {
      expect(buildArtefact[a.id]).toBeTypeOf('function')
      for (const text of [a.name, a.teaser, a.origin, a.principle, a.impact]) expect(text.length).toBeGreaterThan(5)
    }
  })

  it('builds the room: 6 pickable artefacts on the carousel and an exit door', () => {
    const scene = new THREE.Scene()
    const lab = buildTechLabScene(scene, new THREE.PerspectiveCamera())
    expect(lab.items).toHaveLength(6)
    expect(lab.items.map((i) => i.pivot.userData.pick)).toEqual([0, 1, 2, 3, 4, 5])
    expect(lab.door.userData.pick).toBe('exit')

    const carousel = lab.items[0]!.pivot.parent!
    lab.update(1, 0.5, null, false, false)
    const turned = carousel.rotation.y
    expect(turned).toBeGreaterThan(0)
    lab.update(2, 0.5, 2, true, false) // paused while an artefact is open
    expect(carousel.rotation.y).toBe(turned)
  })

  it('swaps a placeholder for a loaded model and keeps animating', () => {
    for (const a of artefacts) {
      const art = buildArtefact[a.id]()
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ name: 'screen' }))
      art.dress({ object: mesh })
      expect(art.object.getObjectById(mesh.id)).toBe(mesh)
      art.update(0.5, false)
      art.update(3, true)
    }
  })
})
