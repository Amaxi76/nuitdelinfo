<script setup lang="ts">
import * as THREE from 'three'
import { museumName, rooms } from '~/data/rooms'
import { box, column, sign } from '~/museum/architecture'
import { garageDoor, redCarpet } from '~/museum/garage'
import { M, worldUV } from '~/museum/materials'
import { LIGHTING } from '~/museum/lighting'
import { facades, type Facade } from '~/museum/facades'

// Gallery layout: entrances side by side along the north wall (z = 0), one bay of BAY metres each,
// bay i centred on x = i * BAY. The visitor walks in the corridor between z = Z_MIN and z = Z_MAX.
const BAY = 16
const DEPTH = 18
const HEIGHT = 14
const X_MIN = -9
const X_MAX = (rooms.length - 1) * BAY + 9
const Z_MIN = 2.2
const Z_MAX = 14
const VIEW_Z = 10.5 // from here a 14 m entrance fills the screen width
const EYE = 1.7

const route = useRoute()
const startBay = Math.max(0, rooms.findIndex((r) => r.id === route.query.salle))
const bay = ref(startBay)
const room = computed(() => rooms[bay.value]!)
const hoverDoor = ref(false)

// Camera state. Yaw 0 faces the entrances (−z).
const pos = new THREE.Vector3(startBay * BAY, EYE, route.query.salle ? VIEW_Z - 2 : 13)
const vel = new THREE.Vector3()
let yaw = 0
let pitch = 0.16
let targetYaw = 0
let targetPitch = 0.16
// Autopilot: glides to a spot, then optionally runs onArrive (used for "next room" and for entering).
let auto: { to: THREE.Vector3; onArrive?: () => void } | null = { to: new THREE.Vector3(startBay * BAY, EYE, VIEW_Z) }
let leaving = false

const keys = new Set<string>()
const faceEntrances = () => {
  targetYaw = Math.round(targetYaw / (Math.PI * 2)) * Math.PI * 2
}

function goTo(i: number) {
  if (leaving) return
  i = THREE.MathUtils.clamp(i, 0, rooms.length - 1)
  faceEntrances()
  targetPitch = 0.16
  auto = { to: new THREE.Vector3(i * BAY, EYE, VIEW_Z) }
}
function enter(i = bay.value) {
  if (leaving) return
  faceEntrances()
  targetPitch = 0
  const go = () => {
    if (leaving) return
    leaving = true
    navigateTo(`/salle/${rooms[i]!.id}`)
  }
  auto = { to: new THREE.Vector3(i * BAY, EYE, Z_MIN), onArrive: go } // target must stay inside the walk clamp
  setTimeout(go, 1500) // the walk is cosmetic: on a slow or throttled GPU, go through anyway
}
let leaveBy = () => navigateTo('/') // replaced once the door exists: it rolls up first
function exitMuseum() {
  leaveBy()
}

function onKeyDown(e: KeyboardEvent) {
  if (e.target instanceof HTMLButtonElement && (e.key === 'Enter' || e.key === ' ')) return
  if (e.key === 'Enter' || e.code === 'Space') enter()
  else if (e.code === 'PageUp') goTo(bay.value - 1)
  else if (e.code === 'PageDown') goTo(bay.value + 1)
  else keys.add(e.code)
  if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault()
}
const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code)
const onBlur = () => keys.clear()
onMounted(() => {
  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
  window.addEventListener('blur', onBlur)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeyDown)
  window.removeEventListener('keyup', onKeyUp)
  window.removeEventListener('blur', onBlur)
})

const host = ref<HTMLDivElement>()
useScene(host, ({ scene, camera, canvas }) => {
  scene.background = new THREE.Color(0x1d1a16)
  scene.environmentIntensity = LIGHTING.env.gallery
  scene.add(new THREE.HemisphereLight(0xfff4e6, 0x8a7a66, 0.35))

  const len = X_MAX - X_MIN + 6
  const midX = (X_MIN + X_MAX) / 2
  const stone = M.stone(0xdccfb6)
  const marble = M.marble()

  // Floor, back wall, end walls, ceiling. Separate slabs (not a shell) so each gets its own material and UV scale.
  const floor = new THREE.Mesh(worldUV(new THREE.PlaneGeometry(len, DEPTH).rotateX(-Math.PI / 2), 3), M.floor())
  floor.position.set(midX, 0, DEPTH / 2)
  floor.userData.noCast = true
  scene.add(floor)
  const shell = (m: THREE.Mesh) => {
    m.userData.noCast = true
    return m
  }
  scene.add(shell(box(len, HEIGHT, 0.6, stone, midX, HEIGHT / 2, -0.3)))
  scene.add(shell(box(len, HEIGHT, 0.6, stone, midX, HEIGHT / 2, DEPTH + 0.3)))
  scene.add(shell(box(0.6, HEIGHT, DEPTH, stone, X_MIN - 3.3, HEIGHT / 2, DEPTH / 2)))
  scene.add(shell(box(0.6, HEIGHT, DEPTH, stone, X_MAX + 3.3, HEIGHT / 2, DEPTH / 2)))
  scene.add(shell(box(len, 0.4, DEPTH, M.plaster(0xf0ebe1), midX, HEIGHT + 0.2, DEPTH / 2)))

  // Coffered ceiling and a continuous skylight down the middle.
  const beam = M.plaster(0xe9e2d4)
  for (let z = 1; z < DEPTH; z += 4) scene.add(shell(box(len, 0.6, 0.35, beam, midX, HEIGHT - 0.3, z)))
  for (let x = X_MIN - 3; x <= X_MAX + 3; x += 4) scene.add(shell(box(0.35, 0.6, DEPTH, beam, x, HEIGHT - 0.3, DEPTH / 2)))
  scene.add(shell(box(len, 0.02, 1.6, M.light(0xfff6e6, 1.1), midX, HEIGHT - 0.02, DEPTH / 2)))

  // North side: shared Greek frame of every entrance — plinth, giant columns between bays, entablature.
  scene.add(box(len, 0.4, 0.9, marble, midX, 0.2, 0.45))
  for (let i = 0; i <= rooms.length; i++) {
    const c = column(10.4, 0.72)
    c.position.set(i * BAY - BAY / 2, 0, 1.0)
    scene.add(c)
  }
  scene.add(box(len, 0.8, 2.0, marble, midX, 10.8, 1.0))
  scene.add(box(len, 1.0, 1.8, stone, midX, 11.7, 0.9))
  scene.add(box(len, 0.35, 2.4, marble, midX, 12.37, 1.2))
  const frieze = sign(`${museumName.toUpperCase()}  ·  GALERIE DES EXPOSITIONS`, 30, 0.7, { fg: '#6a5232', shadow: true })
  frieze.position.set(startBay * BAY, 11.7, 1.81)
  scene.add(frieze)

  // South side: free-standing colonnade in front of tall clerestory windows; sunlight comes through them.
  for (let x = X_MIN - 1; x <= X_MAX + 1; x += 8) {
    const c = column(10.4, 0.6)
    c.position.set(x, 0, DEPTH - 2.4)
    scene.add(c)
    scene.add(box(2.2, 7, 0.1, M.light(0xdfeeff, 1.2), x + 4, 6.2, DEPTH - 0.06))
  }
  scene.add(box(len, 0.9, 1.6, marble, midX, 10.85, DEPTH - 2.4))

  // West end: the way back out to the forecourt, a roll-up steel door at the end of a red carpet.
  const garage = garageDoor()
  const exitDoor = garage.object
  exitDoor.scale.setScalar(1.6)
  exitDoor.rotation.y = Math.PI / 2
  exitDoor.position.set(X_MIN - 3.0, 0, VIEW_Z)
  exitDoor.userData.pick = 'exit'
  scene.add(exitDoor)
  const carpet = redCarpet(2 - X_MIN, 2.2) // from the first entrance (x = 0) to the door
  carpet.rotation.y = -Math.PI / 2 // runs towards −x
  carpet.position.set(0, 0, VIEW_Z)
  scene.add(carpet)
  leaveBy = () => {
    if (leaving) return
    leaving = true
    garage.open(() => navigateTo('/'))
  }

  // The seven entrances.
  const built: Facade[] = rooms.map((r, i) => {
    const f = facades[r.facade](r.name)
    f.group.position.x = i * BAY
    f.group.userData.pick = i // the whole entrance is clickable, not only the leaves
    scene.add(f.group)
    return f
  })
  const pickables = [scene] // nearest surface wins: a column in front of a door blocks the click

  // Sun through the south windows. Fixed, covering the whole gallery, so its shadow map is computed once (static).
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.6)
  sun.castShadow = true
  sun.shadow.mapSize.set(4096, 4096) // ~4 cm per texel over the whole gallery
  sun.position.set(midX - 14, 30, DEPTH + 18)
  sun.target.position.set(midX, 0, DEPTH / 2)
  const half = len / 2 + 4
  Object.assign(sun.shadow.camera, { left: -half, right: half, top: 24, bottom: -24, near: 1, far: 120 })
  sun.shadow.bias = -0.0004
  sun.shadow.normalBias = 0.04
  scene.add(sun, sun.target)

  // Mouse: drag to look around; a click (no drag) on a door goes through it.
  let drag: { x: number; y: number; moved: number } | null = null
  canvas.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, y: e.clientY, moved: 0 }
    canvas.setPointerCapture(e.pointerId)
  })
  canvas.addEventListener('pointermove', (e) => {
    if (drag && e.buttons & 1) {
      const dx = e.clientX - drag.x
      const dy = e.clientY - drag.y
      drag.moved += Math.abs(dx) + Math.abs(dy)
      drag.x = e.clientX
      drag.y = e.clientY
      targetYaw -= dx * 0.0032
      targetPitch = THREE.MathUtils.clamp(targetPitch - dy * 0.0028, -0.6, 0.7)
      if (drag.moved > 4) auto = auto?.onArrive ? auto : null
      return
    }
    const p = pickAt<number | 'exit'>(e, camera, pickables)
    hoverDoor.value = p !== null
    canvas.style.cursor = p !== null ? 'pointer' : 'grab'
  })
  canvas.addEventListener('pointerup', (e) => {
    const click = drag && drag.moved < 6
    drag = null
    if (!click) return
    const p = pickAt<number | 'exit'>(e, camera, pickables)
    if (p === 'exit') exitMuseum()
    else if (p !== null) enter(p)
  })

  const fwd = new THREE.Vector3()
  const right = new THREE.Vector3()
  const want = new THREE.Vector3()
  return (t, dt) => {
    // Keyboard walking (physical keys: ZQSD on AZERTY = WASD on QWERTY), eased so the camera never jerks.
    const f = +(keys.has('KeyW') || keys.has('ArrowUp')) - +(keys.has('KeyS') || keys.has('ArrowDown'))
    const s = +(keys.has('KeyD') || keys.has('ArrowRight')) - +(keys.has('KeyA') || keys.has('ArrowLeft'))
    if ((f || s) && !auto?.onArrive) auto = null
    fwd.set(-Math.sin(yaw), 0, -Math.cos(yaw))
    right.set(Math.cos(yaw), 0, -Math.sin(yaw))
    want.set(0, 0, 0).addScaledVector(fwd, f).addScaledVector(right, s)
    if (want.lengthSq() > 0) want.normalize().multiplyScalar(keys.has('ShiftLeft') || keys.has('ShiftRight') ? 6.5 : 3.4)
    vel.lerp(want, Math.min(1, dt * 6))
    if (auto) {
      pos.lerp(auto.to, Math.min(1, dt * 1.6))
      vel.set(0, 0, 0)
      if (pos.distanceTo(auto.to) < 0.08) {
        const done = auto.onArrive
        auto = null
        done?.()
      }
    } else pos.addScaledVector(vel, dt)
    pos.x = THREE.MathUtils.clamp(pos.x, X_MIN, X_MAX)
    pos.z = THREE.MathUtils.clamp(pos.z, Z_MIN, Z_MAX)
    pos.y = EYE + Math.sin(t * 7) * 0.012 * Math.min(1, vel.length() / 3) // faint step sway while walking

    yaw += (targetYaw - yaw) * Math.min(1, dt * 8)
    pitch += (targetPitch - pitch) * Math.min(1, dt * 8)
    camera.position.copy(pos)
    camera.rotation.set(pitch, yaw, 0, 'YXZ')

    bay.value = THREE.MathUtils.clamp(Math.round(pos.x / BAY), 0, rooms.length - 1)
    frieze.position.x = THREE.MathUtils.clamp(pos.x, 0, (rooms.length - 1) * BAY)
    for (const b of built) b.update?.(t)
    garage.update(dt)
  }
})
</script>

<template>
  <div class="gallery">
    <div ref="host" class="canvas" />

    <NuxtLink to="/" class="hud back">← Sortir du musée</NuxtLink>
    <p class="hud help">
      <kbd>Z</kbd><kbd>Q</kbd><kbd>S</kbd><kbd>D</kbd> / <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> ou flèches : marcher ·
      <kbd>Maj</kbd> : courir · glisser la souris : regarder · clic sur une porte ou <kbd>Entrée</kbd> : entrer
    </p>

    <button class="hud nav left" :disabled="bay === 0" aria-label="Entrée précédente" @click="goTo(bay - 1)">‹</button>
    <button class="hud nav right" :disabled="bay === rooms.length - 1" aria-label="Entrée suivante" @click="goTo(bay + 1)">›</button>

    <Transition name="swap" mode="out-in">
      <section :key="room.id" class="hud card" aria-live="polite">
        <p class="kicker">Exposition {{ bay + 1 }} / {{ rooms.length }}</p>
        <h2>{{ room.name }}</h2>
        <p>{{ room.intro }}</p>
        <button class="go" @click="enter()">Entrer dans l'exposition</button>
      </section>
    </Transition>
  </div>
</template>

<style scoped>
.gallery { position: fixed; inset: 0; font-family: 'Cormorant Garamond', Georgia, serif; color: #f6f1e7; }
.canvas { position: absolute; inset: 0; cursor: grab; }
.hud { position: absolute; z-index: 1; }
.back { top: 16px; left: 16px; color: inherit; text-decoration: none; padding: 8px 16px; border-radius: 999px; background: #14110ecc; backdrop-filter: blur(6px); }
.help { top: 16px; right: 16px; margin: 0; max-width: 420px; text-align: right; font: 13px/1.6 system-ui, sans-serif; color: #f6f1e7; text-shadow: 0 1px 3px #000c; }
kbd { display: inline-block; min-width: 1.4em; padding: 0 4px; margin: 0 1px; border: 1px solid #f6f1e780; border-radius: 4px; text-align: center; font-size: 12px; }
button { font: inherit; cursor: pointer; border: none; color: inherit; }
.nav { top: 50%; transform: translateY(-50%); width: 52px; height: 52px; border-radius: 50%; font-size: 2rem; line-height: 1; background: #14110ecc; backdrop-filter: blur(6px); }
.nav:disabled { opacity: 0.3; cursor: default; }
.nav:not(:disabled):hover, .nav:focus-visible, .back:hover, .back:focus-visible, .go:hover, .go:focus-visible { outline: 2px solid #e9c86a; }
.left { left: 16px; }
.right { right: 16px; }
.card { bottom: 24px; left: 50%; transform: translateX(-50%); width: min(620px, calc(100% - 140px)); box-sizing: border-box; padding: 14px 22px 18px; border-radius: 4px; text-align: center; background: linear-gradient(#14110ee6, #14110ef2); border-top: 1px solid #e9c86a; backdrop-filter: blur(8px); }
.kicker { margin: 0; font: 600 11px/1.6 system-ui, sans-serif; letter-spacing: 0.2em; text-transform: uppercase; color: #e9c86a; }
.card h2 { margin: 2px 0 6px; font-size: 1.5rem; font-weight: 600; }
.card p { margin: 0 0 12px; opacity: 0.85; }
.go { padding: 9px 22px; border-radius: 2px; background: #b8953a; color: #14110e; font-weight: 700; letter-spacing: 0.04em; }
.swap-enter-active, .swap-leave-active { transition: opacity 0.3s, transform 0.3s; }
.swap-enter-from { opacity: 0; transform: translate(-50%, 10px); }
.swap-leave-to { opacity: 0; transform: translate(-50%, -10px); }
</style>
