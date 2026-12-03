<script setup lang="ts">
import * as THREE from 'three'
import { museumName, rooms } from '~/data/rooms'
import { box, column, doorway, hallShell, marble, textPlane } from '~/museum/architecture'

const route = useRoute()
const n = rooms.length
const STEP = (Math.PI * 2) / n
// Coming back from a room re-selects its door.
const sel = ref(Math.max(0, rooms.findIndex((r) => r.id === route.query.salle)))
const room = computed(() => rooms[sel.value]!)
const css = (c: number) => '#' + c.toString(16).padStart(6, '0')

let target = -sel.value * STEP
let entering = 0
let now = 0

// Turn the carousel the short way round to door k.
function select(k: number) {
  if (entering) return
  k = ((k % n) + n) % n
  let d = (k - sel.value + n) % n
  if (d > n / 2) d -= n
  target -= d * STEP
  sel.value = k
}
function enter() {
  if (!entering) entering = now || 1e-3
}
function onKey(e: KeyboardEvent) {
  if (e.key === 'ArrowLeft') select(sel.value - 1)
  else if (e.key === 'ArrowRight') select(sel.value + 1)
  else if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) enter()
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))

const host = ref<HTMLDivElement>()
useScene(host, ({ scene, camera, canvas }) => {
  scene.background = new THREE.Color(0x1a1612)
  scene.add(new THREE.HemisphereLight(0xfff6e8, 0xcfc4ae, 1.1))

  // Hall: shell, two colonnades with beams, museum name on the back wall.
  const shell = hallShell(30, 12, 36, 0xe9dfca, 0xcfc4ae)
  shell.position.z = -8
  scene.add(shell)
  const m = marble()
  for (const x of [-9, 9]) {
    for (let z = 6; z >= -22; z -= 4) {
      const c = column(9, 0.45, m)
      c.position.set(x, 0, z)
      scene.add(c)
    }
    scene.add(box(1.4, 0.8, 30, m, x, 9.4, -8))
  }
  const title = textPlane(museumName.toUpperCase(), 14, 1, '#5a4526', '#e9dfca')
  title.position.set(0, 9.5, -25.9)
  scene.add(title)

  // Carousel: doors on a circle around C; the group turns so the selected door faces the visitor.
  const R = Math.max(4.5, (n * 3.4) / (Math.PI * 2))
  const C = new THREE.Vector3(0, 0, -6 - R)
  const dais = new THREE.Mesh(new THREE.CylinderGeometry(R + 1.6, R + 1.8, 0.3, 64), marble(0xdcd2bf))
  dais.position.set(C.x, 0.15, C.z)
  scene.add(dais)
  const carousel = new THREE.Group()
  carousel.position.set(C.x, 0.3, C.z)
  carousel.rotation.y = target
  scene.add(carousel)
  const doors = rooms.map((r, k) => {
    const d = doorway(r.theme.door, r.theme.accent, r.name)
    d.position.set(Math.sin(k * STEP) * R, 0, Math.cos(k * STEP) * R)
    d.rotation.y = k * STEP
    d.userData.pick = k
    carousel.add(d)
    return d
  })
  // Fixed spotlight on the front slot: whichever door is selected stands in the light.
  const spot = new THREE.SpotLight(0xfff0d6, 120, 14, 0.4, 0.6)
  spot.position.set(0, 8, C.z + R + 3)
  spot.target.position.set(0, 1.6, C.z + R)
  scene.add(spot, spot.target)

  const start = new THREE.Vector3(0, 1.7, 3)
  const atDoor = new THREE.Vector3(0, 1.9, C.z + R + 1.4)
  const look = new THREE.Vector3(0, 1.9, C.z + R)
  camera.position.copy(start).setZ(7) // short walk-in on arrival
  camera.lookAt(look)

  canvas.addEventListener('pointermove', (e) => {
    canvas.style.cursor = pickAt<number>(e, camera, doors) !== null ? 'pointer' : 'default'
  })
  canvas.addEventListener('click', (e) => {
    const k = pickAt<number>(e, camera, doors)
    if (k === sel.value) enter()
    else if (k !== null) select(k)
  })

  return (t, dt) => {
    now = t
    carousel.rotation.y += (target - carousel.rotation.y) * Math.min(1, dt * 4)
    doors.forEach((d, k) => {
      const on = k === sel.value
      d.scale.setScalar(THREE.MathUtils.lerp(d.scale.x, on ? 1.08 : 0.85, dt * 6))
      const panel = d.userData.panel as THREE.MeshStandardMaterial
      panel.emissiveIntensity = THREE.MathUtils.lerp(panel.emissiveIntensity, on ? 0.25 + 0.1 * Math.sin(t * 3) : 0, dt * 6)
    })
    if (!entering) {
      camera.position.lerp(start, Math.min(1, dt * 2))
      return
    }
    const k = Math.min((t - entering) / 1.2, 1)
    camera.position.lerpVectors(start, atDoor, k * k * (3 - 2 * k))
    camera.lookAt(look)
    if (k === 1 && entering > 0) {
      entering = -1
      navigateTo(`/salle/${room.value.id}`)
    }
  }
})
</script>

<template>
  <div class="hall">
    <div ref="host" class="canvas" />

    <header class="hud top">
      <h1>Hall d'accueil</h1>
      <p>Choisissez une salle avec les flèches, puis cliquez sur sa porte.</p>
    </header>
    <NuxtLink to="/" class="hud back">← Sortir du musée</NuxtLink>

    <button class="hud nav left" aria-label="Porte précédente" @click="select(sel - 1)">←</button>
    <button class="hud nav right" aria-label="Porte suivante" @click="select(sel + 1)">→</button>

    <Transition name="swap" mode="out-in">
      <section :key="room.id" class="hud card" :style="{ '--accent': css(room.theme.accent), '--wall': css(room.theme.wall) }" aria-live="polite">
        <div class="preview" aria-hidden="true">{{ room.theme.icon }}</div>
        <div class="info">
          <h2>{{ room.name }}</h2>
          <p>{{ room.intro }}</p>
          <ul>
            <li v-for="w in room.walls" :key="w.title"><strong>{{ w.title }}</strong> : {{ w.exhibits.map((e) => e.name).join(', ') }}</li>
          </ul>
          <button class="go" @click="enter">Entrer dans la salle</button>
        </div>
      </section>
    </Transition>
    <p class="hud dots" aria-hidden="true">
      <span v-for="(r, k) in rooms" :key="r.id" :class="{ on: k === sel }" />
    </p>
  </div>
</template>

<style scoped>
.hall { position: fixed; inset: 0; font-family: Georgia, serif; color: #fff; }
.canvas { position: absolute; inset: 0; }
.hud { position: absolute; z-index: 1; }
.top { top: 14px; left: 50%; transform: translateX(-50%); text-align: center; text-shadow: 0 2px 6px #000a; pointer-events: none; color: #3a2e1f; }
.top h1 { margin: 0; font-size: 1.6rem; letter-spacing: 0.06em; }
.top p { margin: 4px 0 0; }
.back { top: 16px; left: 16px; color: #fff; text-decoration: none; padding: 8px 14px; border-radius: 999px; background: #0008; }
button { font: inherit; cursor: pointer; border: none; color: #fff; }
.nav { top: 42%; width: 56px; height: 56px; border-radius: 50%; font-size: 1.6rem; background: #000a; }
.nav:hover, .nav:focus-visible, .back:hover, .back:focus-visible { background: #000d; outline: 2px solid #fff8; }
.left { left: 16px; }
.right { right: 16px; }
.card { bottom: 34px; left: 50%; transform: translateX(-50%); display: flex; gap: 16px; width: min(680px, calc(100% - 32px)); box-sizing: border-box; padding: 14px; border-radius: 14px; background: #14110ee6; border-top: 4px solid var(--accent); }
.preview { flex: none; width: 110px; border-radius: 10px; display: grid; place-items: center; font-size: 3.4rem; background: linear-gradient(160deg, var(--wall), var(--accent)); }
.info h2 { margin: 0 0 4px; font-size: 1.25rem; }
.info p { margin: 0 0 6px; opacity: 0.9; }
.info ul { margin: 0 0 10px; padding-left: 18px; font-size: 0.9rem; }
.go { padding: 8px 18px; border-radius: 999px; background: var(--accent); }
.go:hover, .go:focus-visible { outline: 2px solid #fff; }
.dots { bottom: 6px; left: 50%; transform: translateX(-50%); margin: 0; display: flex; gap: 8px; }
.dots span { width: 8px; height: 8px; border-radius: 50%; background: #fff6; }
.dots .on { background: #fff; }
.swap-enter-active, .swap-leave-active { transition: opacity 0.25s, transform 0.25s; }
.swap-enter-from { opacity: 0; transform: translate(-50%, 12px); }
.swap-leave-to { opacity: 0; transform: translate(-50%, -12px); }
</style>
