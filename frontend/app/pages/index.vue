<script setup lang="ts">
import * as THREE from 'three'
import { museumName } from '~/data/rooms'
import { TEMPLE, buildTempleScene } from '~/museum/templeScene'

const host = ref<HTMLDivElement>()
const hoverDoor = ref(false)
let entering = 0 // time the walk-in started, 0 = not entering
let now = 0

function enter() {
  if (!entering) entering = now || 1e-3 // stay truthy even on the very first frame
}

useScene(
  host,
  ({ scene, camera, canvas }) => {
    const { door, update } = buildTempleScene(scene)
    const { TOP, WALL, CZ } = TEMPLE

    const start = new THREE.Vector3(0, 1.7, 13)
    const look = new THREE.Vector3(0, 7.4, CZ)
    const approach = new THREE.Vector3(0, 0.15, -1.4) // slight lean towards the door while it is hovered
    const inside = new THREE.Vector3(0, TOP + 1.7, WALL + 1.6)
    const doorCentre = new THREE.Vector3(0, TOP + 3, WALL)
    camera.position.copy(start)
    camera.lookAt(look)

    canvas.addEventListener('pointermove', (e) => {
      hoverDoor.value = !entering && pickAt(e, camera, [door]) === 'door'
      canvas.style.cursor = hoverDoor.value ? 'pointer' : 'default'
    })
    canvas.addEventListener('click', (e) => {
      if (pickAt(e, camera, [door])) enter()
    })

    let glow = 0
    return (t) => {
      now = t
      glow = THREE.MathUtils.lerp(glow, hoverDoor.value || entering ? 1 : 0, 0.08)
      update(t, glow, camera)
      if (!entering) {
        camera.position.copy(start).addScaledVector(approach, glow)
        camera.position.x += Math.sin(t * 0.2) * 0.6 // idle sway so the scene feels alive
        camera.lookAt(look)
        return
      }
      // Walk across the forecourt and up the stair to the door, then hand over to the hall.
      const k = Math.min((t - entering) / 3, 1)
      const e = k * k * (3 - 2 * k)
      camera.position.lerpVectors(start, inside, e)
      camera.lookAt(look.clone().lerp(doorCentre, e))
      if (k === 1 && entering > 0) {
        entering = -1 // navigate once
        navigateTo('/hall')
      }
    }
  },
  { toneMapping: THREE.ACESFilmicToneMapping, exposure: 0.85 },
)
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
