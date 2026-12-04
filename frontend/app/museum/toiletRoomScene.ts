import * as THREE from 'three'
import { centerpiece } from '~/data/toilettes'
import { box, cyl, sign } from '~/museum/architecture'
import { LIGHTING } from '~/museum/lighting'
import { M, worldUV } from '~/museum/materials'
import { buildModel, type Model } from '~/museum/models'

const R = 7
const H = 5.5
const EYE = 1.6

export function buildToiletRoomScene(scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
  scene.background = new THREE.Color(0x0c0a08)
  scene.environmentIntensity = LIGHTING.env.room
  camera.rotation.order = 'YXZ'
  camera.rotation.x = -0.06
  camera.position.set(0, EYE, 5.4)
  const gold = M.metal(0xd4af37, 0.22)
  const marble = M.marble(0xf3eee6, 0x8a7f72, 3)

  const wall = new THREE.Mesh(worldUV(new THREE.CylinderGeometry(R, R, H, 96, 1, true), 2.5), (marble as THREE.MeshStandardMaterial).clone())
  ;(wall.material as THREE.Material).side = THREE.BackSide
  wall.position.y = H / 2
  const floor = new THREE.Mesh(worldUV(new THREE.CircleGeometry(R, 96).rotateX(-Math.PI / 2), 2.5), M.floor(0xefe9df, 0x8f8578))
  const dome = new THREE.Mesh(new THREE.SphereGeometry(R, 64, 24, 0, Math.PI * 2, 0.12, Math.PI / 2 - 0.12), M.plaster(0xf2e6cf).clone())
  ;(dome.material as THREE.Material).side = THREE.BackSide
  dome.position.y = H
  const oculus = new THREE.Mesh(new THREE.CircleGeometry(R * Math.sin(0.12), 48).rotateX(Math.PI / 2), M.light(0xfff2d8, 1.3))
  oculus.position.y = H + R * Math.cos(0.12) - 0.02
  for (const m of [wall, floor, dome, oculus]) m.userData.noCast = true
  scene.add(wall, floor, dome, oculus)

  const ring = (r: number, y: number, tube: number, rotX = Math.PI / 2) => {
    const t = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 8, 128).rotateX(rotX), gold)
    t.position.y = y
    t.userData.noCast = true
    return scene.add(t)
  }
  ring(R - 0.06, 0.12, 0.08)
  ring(R - 0.03, 1.1, 0.03)
  ring(R - 0.1, H - 0.1, 0.14)
  ring(R - 0.05, H - 0.45, 0.03)
  for (const r of [2.2, 2.32, 4.6]) ring(r, 0.002, 0.02)
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2
    if (Math.abs(Math.sin(a)) < 0.25 && Math.cos(a) > 0) continue
    const p = box(0.05, H - 1.5, 0.02, gold, Math.sin(a) * (R - 0.03), 1.1 + (H - 1.5) / 2 - 0.1, Math.cos(a) * (R - 0.03))
    p.rotation.y = a
    scene.add(p)
  }
  for (let i = 0; i < 12; i++) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(R - 0.04, 0.05, 8, 48, Math.PI / 2 - 0.12), gold)
    rib.rotation.y = (i / 12) * Math.PI * 2
    rib.position.y = H
    rib.userData.noCast = true
    scene.add(rib)
  }
  for (const phi of [0.45, 0.85, 1.2]) ring(R * Math.sin(phi), H + R * Math.cos(phi), 0.04)
  ring(R * Math.sin(0.12), H + R * Math.cos(0.12) - 0.05, 0.08)

  const ped = new THREE.Group()
  const darkMarble = M.marble(0x2a2522, 0xc9a24a, 7)
  ped.add(cyl(1.5, 1.55, 0.15, darkMarble, 0, 0.075, 0, 96), cyl(1.25, 1.3, 0.15, marble, 0, 0.225, 0, 96))
  ped.add(cyl(0.6, 0.7, 0.75, marble, 0, 0.675, 0, 96), cyl(0.75, 0.75, 0.08, darkMarble, 0, 1.09, 0, 96))
  ped.add(cyl(1.56, 1.56, 0.025, gold, 0, 0.15, 0, 96), cyl(1.31, 1.31, 0.025, gold, 0, 0.3, 0, 96), cyl(0.77, 0.77, 0.03, gold, 0, 1.06, 0, 96))
  scene.add(ped)
  const TOP = 1.13

  const holder = new THREE.Group()
  holder.position.y = TOP
  holder.scale.setScalar(1.7)
  holder.userData.pick = 'piece'
  holder.userData.dynamic = true
  let model: Model = buildModel[centerpiece.model]()
  holder.add(model.object)
  scene.add(holder)

  const door = new THREE.Group()
  const lacquer = new THREE.MeshPhysicalMaterial({ color: 0x15110e, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 })
  door.add(box(2.9, 3.9, 0.35, gold, 0, 1.95, -0.1))
  for (const s of [-1, 1]) {
    door.add(box(1.18, 3.0, 0.1, lacquer, s * 0.6, 1.5, 0.1))
    door.add(box(0.9, 2.5, 0.02, gold, s * 0.6, 1.5, 0.16).add(box(0.84, 2.44, 0.03, lacquer, 0, 0, 0.005)))
    door.add(cyl(0.02, 0.02, 0.7, gold, s * 0.1, 1.4, 0.22, 16))
  }
  const label = sign('HALL', 1.6, 0.4, { fg: '#e8c76a', metal: true, glow: 0.3 })
  label.position.set(0, 3.42, 0.12)
  door.add(box(2.4, 0.6, 0.06, darkMarble, 0, 3.42, 0.07), label)
  door.scale.setScalar(0.75)
  door.position.z = R - 0.2
  door.rotation.y = Math.PI
  door.userData.pick = 'exit'
  scene.add(door)

  scene.add(new THREE.HemisphereLight(0xffe6c0, 0x2a2016, 0.25))
  const zenith = new THREE.SpotLight(0xfff0d6, 60, 20, 0.28, 0.6)
  zenith.position.set(0, H + R - 0.5, 0)
  zenith.target = holder
  zenith.castShadow = true
  zenith.userData.dynamicShadow = true
  zenith.shadow.mapSize.set(1024, 1024)
  scene.add(zenith)
  const spots: THREE.SpotLight[] = []
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2
    const s = new THREE.SpotLight(0xffd9a0, 30, 15, 0.32, 0.5)
    s.position.set(Math.sin(a) * 4.5, H - 0.3, Math.cos(a) * 4.5)
    s.target = holder
    spots.push(s)
    scene.add(s)
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8
    const l = new THREE.PointLight(0xffd08a, 4, 5, 2)
    l.position.set(Math.sin(a) * (R - 0.6), 0.4, Math.cos(a) * (R - 0.6))
    scene.add(l)
  }
  const doorSpot = new THREE.SpotLight(0xffe6c0, 25, 10, 0.45, 0.6)
  doorSpot.position.set(0, H - 0.3, R - 2.5)
  doorSpot.target.position.set(0, 1.8, R)
  scene.add(doorSpot, doorSpot.target)
  const glow = new THREE.PointLight(0xffd9a0, 0, 3, 2)
  glow.position.set(0, TOP + 1.2, 0.8)
  scene.add(glow)

  let heat = 0
  return {
    holder,
    door,
    swapModel(next: Model) {
      holder.remove(model.object)
      holder.add(next.object)
      model = next
    },
    update(t: number, dt: number, targetYaw: number, active: boolean) {
      camera.position.z += (3.6 - camera.position.z) * Math.min(1, dt * 2)
      camera.rotation.y += (targetYaw - camera.rotation.y) * Math.min(1, dt * 3)
      heat += ((active ? 1 : 0) - heat) * Math.min(1, dt * 4)
      for (const s of spots) s.intensity = 30 + heat * 45
      zenith.intensity = 60 + 20 * Math.sin(t * 0.8) * 0.5 + heat * 40
      glow.intensity = heat * 6
      holder.rotation.y = Math.sin(t * 0.25) * 0.35
      holder.scale.setScalar(THREE.MathUtils.lerp(holder.scale.x, active ? 1.78 : 1.7, dt * 6))
      model.update?.(t, active)
    },
  }
}
