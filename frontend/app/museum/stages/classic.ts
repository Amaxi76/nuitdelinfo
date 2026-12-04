import * as THREE from 'three'
import { box, hallShell } from '../architecture'
import { M } from '../materials'
import { FX, type Stage } from '../scenography'

// The original room: 10 m plaster hall, marble corner columns, accent frieze, objects on marble pedestals.
export const classic: Stage = {
  size: 10,
  height: 4,
  doorScale: 0.85, // garage door + exit box stay under the 4 m ceiling
  shadows: true,
  fx: () => FX.classic,
  build(scene, room) {
    const th = room.theme
    const R = this.size
    scene.add(hallShell(R, this.height, R, M.plaster(th.wall), M.floor(th.floor, 0x8a8580)))
    scene.add(new THREE.HemisphereLight(th.light, th.floor, 0.5))
    const accent = M.metal(th.accent, 0.35)
    for (const [w, d, x, z] of [[R, 0.1, 0, -R / 2], [R, 0.1, 0, R / 2], [0.1, R, -R / 2, 0], [0.1, R, R / 2, 0]] as const) {
      scene.add(box(w, 0.3, d, accent, x, 3.6, z))
    }
  },
  stand() {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 1, 48), M.marble(0xf6f2ea, 0x9a948c, 5))
    p.position.y = 0.5
    return { object: new THREE.Group().add(p), top: 1 }
  },
}
