<script setup lang="ts">
import * as THREE from 'three'
import { museumName } from '~/data/rooms'
import { box, column, marble, pediment, sign } from '~/museum/architecture'
import { M, worldUV } from '~/museum/materials'
import { LIGHTING } from '~/museum/lighting'

const host = ref<HTMLDivElement>()
const hoverDoor = ref(false)
let entering = 0 // time the walk-in started, 0 = not entering
let now = 0

function enter() {
  if (!entering) entering = now || 1e-3 // stay truthy even on the very first frame
}

useScene(host, ({ scene, camera, canvas }) => {
  scene.background = new THREE.Color(0x9ec9ea)
  scene.fog = new THREE.Fog(0x9ec9ea, 60, 160)
  scene.add(new THREE.HemisphereLight(0xdfeaff, 0xcdb98f, 0.6))
  const sun = new THREE.DirectionalLight(0xfff0d0, 3.2)
  sun.position.set(14, 28, 22)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 90 })
  sun.target.position.set(0, 0, -16)
  sun.shadow.bias = -0.0004
  scene.add(sun.target)
  scene.add(sun)
  const ground = new THREE.Mesh(worldUV(new THREE.PlaneGeometry(300, 300).rotateX(-Math.PI / 2), 4), M.stone(0xcbb894))
  ground.userData.noCast = true
  scene.add(ground)

  // Temple centred on z = -18: six steps up to the stylobate (top at y = 1.5).
  const m = marble()
  scene.environmentIntensity = LIGHTING.env.exterior
  const CZ = -18
  for (let i = 0; i < 6; i++) scene.add(box(26 - i * 0.6, 0.25, 16 - i * 0.6, m, 0, 0.125 + i * 0.25, CZ))
  const TOP = 1.5
  const COL_H = 7
  for (let i = 0; i < 8; i++) {
    for (const z of [CZ + 6, CZ - 6]) {
      const c = column(COL_H, 0.55, m)
      c.position.set(-10.5 + i * 3, TOP, z)
      scene.add(c)
    }
  }
  for (let i = 1; i < 4; i++) {
    for (const x of [-10.5, 10.5]) {
      const c = column(COL_H, 0.55, m)
      c.position.set(x, TOP, CZ + 6 - i * 3)
      scene.add(c)
    }
  }
  // Entablature: architrave + frieze carrying the museum name, then the pediment.
  const ENT = TOP + COL_H
  scene.add(box(23.5, 0.6, 13.5, m, 0, ENT + 0.3, CZ))
  scene.add(box(23.5, 1.1, 13.5, M.stone(0xe2d6bf), 0, ENT + 1.15, CZ))
  const name = sign(museumName.toUpperCase(), 14, 0.9, { fg: '#6a5232', shadow: true })
  name.position.set(0, ENT + 1.15, CZ + 6.76)
  scene.add(name)
  scene.add(box(24.2, 0.3, 14.2, m, 0, ENT + 1.85, CZ))
  const ped = pediment(24.2, 3.2, 14.2, m)
  ped.position.set(0, ENT + 2, CZ)
  scene.add(ped)

  // Cella wall with the great bronze door.
  scene.add(box(15, COL_H, 0.6, M.stone(0xe3d7c0), 0, TOP + COL_H / 2, CZ + 2))
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x8a5a2b, metalness: 0.7, roughness: 0.35, emissive: 0xffc870, emissiveIntensity: 0 })
  const door = new THREE.Group()
  door.add(box(3.4, 5.4, 0.25, doorMat))
  door.add(box(0.06, 5.4, 0.3, new THREE.MeshStandardMaterial({ color: 0x3a2410 }))) // split between the two leaves
  door.add(box(4.2, 0.35, 0.4, M.metal(0xb8953a, 0.3), 0, 2.85, 0))
  door.position.set(0, TOP + 2.7, CZ + 2.35)
  door.userData.pick = 'door'
  scene.add(door)
  const doorLight = new THREE.PointLight(0xffd9a0, 0, 12)
  doorLight.position.set(0, TOP + 4, CZ + 5)
  scene.add(doorLight)

  const start = new THREE.Vector3(0, 1.7, 4)
  const inside = new THREE.Vector3(0, TOP + 1.7, CZ + 3.2)
  const look = new THREE.Vector3(0, 6.5, CZ)
  camera.position.copy(start)
  camera.lookAt(look)

  canvas.addEventListener('pointermove', (e) => {
    hoverDoor.value = !entering && pickAt(e, camera, [door]) === 'door'
    canvas.style.cursor = hoverDoor.value ? 'pointer' : 'default'
  })
  canvas.addEventListener('click', (e) => {
    if (pickAt(e, camera, [door])) enter()
  })

  return (t) => {
    now = t
    doorMat.emissiveIntensity = THREE.MathUtils.lerp(doorMat.emissiveIntensity, hoverDoor.value || entering ? 0.35 : 0, 0.1)
    doorLight.intensity = doorMat.emissiveIntensity * 60
    if (!entering) {
      camera.position.x = Math.sin(t * 0.2) * 0.6 // idle sway so the scene feels alive
      camera.lookAt(look)
      return
    }
    // Walk up the steps to the door, then hand over to the hall.
    const k = Math.min((t - entering) / 2.2, 1)
    const e = k * k * (3 - 2 * k)
    camera.position.lerpVectors(start, inside, e)
    camera.lookAt(look.clone().lerp(new THREE.Vector3(0, TOP + 2.5, CZ), e))
    if (k === 1 && entering > 0) {
      entering = -1 // navigate once
      navigateTo('/hall')
    }
  }
})
</script>

<template>
  <div class="exterior">
    <div ref="host" class="canvas" />
    <header class="hud">
      <h1>{{ museumName }}</h1>
      <p>Cliquez sur la grande porte pour entrer.</p>
    </header>
    <button class="enter" @click="enter">Entrer dans le musée</button>
  </div>
</template>

<style scoped>
.exterior { position: fixed; inset: 0; font-family: Georgia, serif; color: #fff; }
.canvas { position: absolute; inset: 0; }
.hud { position: absolute; top: 16px; left: 50%; transform: translateX(-50%); text-align: center; text-shadow: 0 2px 6px #0008; pointer-events: none; }
.hud h1 { margin: 0; font-size: 2rem; letter-spacing: 0.08em; }
.hud p { margin: 6px 0 0; }
.enter { position: absolute; bottom: 24px; left: 50%; transform: translateX(-50%); font: inherit; font-size: 1.1rem; cursor: pointer; border: none; border-radius: 999px; padding: 14px 28px; background: #8a5a2bdd; color: #fff; }
.enter:hover, .enter:focus-visible { background: #a06a35; outline: 2px solid #fff8; }
</style>
