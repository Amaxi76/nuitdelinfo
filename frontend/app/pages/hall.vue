<script setup lang="ts">
import * as THREE from 'three'
import { museumName, rooms } from '~/data/rooms'
import { box, column, sign } from '~/museum/architecture'
import { garageDoor, redCarpet } from '~/museum/garage'
import { M, worldUV } from '~/museum/materials'
import { LIGHTING } from '~/museum/lighting'
import { facades, type Facade } from '~/museum/facades'
import { EYE, framing } from '~/museum/hallFraming'

// Gallery layout: entrances side by side along the north wall (z = 0), one bay of BAY metres each,
// bay i centred on x = i * BAY. No free walking: the camera faces the entrances and glides from bay to bay
// with the side chevrons, at a fixed height, tilt and distance.
const BAY = 16
const DEPTH = 18
const HEIGHT = 14
const X_MIN = -9
const X_MAX = (rooms.length - 1) * BAY + 9
const VIEW_Z = 10.5 // where the visitor stands (the west exit door is placed on this line)
const HOP = 0.85 // seconds to glide to the next bay

const route = useRoute()
const startBay = Math.max(0, rooms.findIndex((r) => r.id === route.query.salle))
const bay = ref(startBay)
const room = computed(() => rooms[bay.value]!)

interface TopItem {
  id: string
  name: string
  roomId: string
  likes: number
}
interface GuestEntry {
  id: number
  author: string
  message: string
  source: 'terminal' | 'web'
  createdAt: string
}

const showGuestbook = ref(false)
const topExhibits = ref<TopItem[]>([])
const guestbookEntries = ref<GuestEntry[]>([])
const totalLikes = ref(0)
const authorInput = ref('')
const messageInput = ref('')
const submitting = ref(false)

async function loadMuseumState() {
  try {
    const data = await $fetch<{ totalLikes: number; top: TopItem[]; guestbook: GuestEntry[] }>('/api/museum/state')
    totalLikes.value = data.totalLikes
    topExhibits.value = data.top
    guestbookEntries.value = data.guestbook
  } catch {
    // Non-blocking: 3D gallery still works offline
  }
}

async function toggleGuestbook() {
  showGuestbook.value = !showGuestbook.value
  if (showGuestbook.value) await loadMuseumState()
}

async function submitGuestbook() {
  if (!messageInput.value.trim() || submitting.value) return
  submitting.value = true
  try {
    const data = await $fetch<{ guestbook: GuestEntry[] }>('/api/museum/guestbook', {
      method: 'POST',
      body: { author: authorInput.value, message: messageInput.value },
    })
    guestbookEntries.value = data.guestbook
    messageInput.value = ''
  } finally {
    submitting.value = false
  }
}

let glide: { from: number; to: number; t: number; dur: number } | null = null
let entering: { t: number } | null = null
let leaving = false
let x = startBay * BAY

// Chevrons: next/previous entrance, wrapping around. Ignored while a glide or the entering walk runs.
function step(dir: -1 | 1) {
  if (glide || entering || leaving) return
  const to = (bay.value + dir + rooms.length) % rooms.length
  const hops = Math.abs(to - bay.value)
  glide = { from: x, to: to * BAY, t: 0, dur: HOP + 0.18 * (hops - 1) }
  bay.value = to
}
function enter(i = bay.value) {
  if (leaving || entering || glide || i !== bay.value) return
  entering = { t: 0 }
  const go = () => {
    if (leaving) return
    leaving = true
    navigateTo(`/salle/${rooms[i]!.id}`)
  }
  setTimeout(go, 1100) // the walk to the door is cosmetic: a throttled tab still goes through
}
let leaveBy = () => navigateTo('/') // replaced once the door exists: it rolls up first
function exitMuseum() {
  leaveBy()
}

function onKeyDown(e: KeyboardEvent) {
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLButtonElement) return
  if (e.key === 'Enter') enter()
  else if (e.key === 'ArrowLeft') step(-1)
  else if (e.key === 'ArrowRight') step(1)
}
onMounted(() => {
  window.addEventListener('keydown', onKeyDown)
  void loadMuseumState()
})
onBeforeUnmount(() => window.removeEventListener('keydown', onKeyDown))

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

  // Mouse: hover shows the door is clickable; a click on the entrance in front of you goes in.
  canvas.addEventListener('pointermove', (e) => {
    const p = glide || entering ? null : pickAt<number | 'exit'>(e, camera, pickables)
    canvas.style.cursor = p === bay.value || p === 'exit' ? 'pointer' : 'default'
  })
  canvas.addEventListener('click', (e) => {
    const p = pickAt<number | 'exit'>(e, camera, pickables)
    if (p === 'exit') exitMuseum()
    else if (p === bay.value) enter(p)
  })

  return (t, dt) => {
    const { z, pitch } = framing(camera.fov, camera.aspect)
    if (glide) {
      glide.t = Math.min(1, glide.t + dt / glide.dur)
      const e = glide.t * glide.t * (3 - 2 * glide.t)
      x = THREE.MathUtils.lerp(glide.from, glide.to, e)
      if (glide.t >= 1) glide = null
    }
    camera.rotation.set(pitch, 0, 0, 'YXZ')
    camera.position.set(x, EYE, z)
    if (entering) {
      // A few steps towards the door, levelling the gaze.
      entering.t = Math.min(1, entering.t + dt / 1.0)
      const e = entering.t * entering.t * (3 - 2 * entering.t)
      camera.position.z = THREE.MathUtils.lerp(z, 3.2, e)
      camera.rotation.x = THREE.MathUtils.lerp(pitch, 0.05, e)
    }
    frieze.position.x = THREE.MathUtils.clamp(x, 0, (rooms.length - 1) * BAY)
    for (const b of built) b.update?.(t)
    garage.update(dt)
  }
})
</script>

<template>
  <div class="gallery">
    <div ref="host" class="canvas" />

    <NuxtLink to="/" class="hud back">← Sortir du musée</NuxtLink>
    <button class="hud guestbook-toggle" @click="toggleGuestbook">
      Livre d'or &amp; Palmarès (♥ {{ totalLikes }})
    </button>

    <aside v-if="showGuestbook" class="hud guestbook-panel" role="dialog" aria-label="Livre d'or et palmarès">
      <div class="gb-head">
        <h3>Palmarès &amp; Livre d'or</h3>
        <button class="gb-close" aria-label="Fermer" @click="showGuestbook = false">×</button>
      </div>
      <p class="gb-sub">État partagé en direct avec la version terminal (curl)</p>
      <ul class="gb-top">
        <li v-for="item in topExhibits" :key="item.id">
          <span>{{ item.name }}</span>
          <strong>♥ {{ item.likes }}</strong>
        </li>
      </ul>
      <form class="gb-form" @submit.prevent="submitGuestbook">
        <label for="gb-author" class="sr-only">Votre nom</label>
        <input id="gb-author" v-model="authorInput" type="text" maxlength="28" placeholder="Votre nom (optionnel)" />
        <label for="gb-message" class="sr-only">Votre message</label>
        <input id="gb-message" v-model="messageInput" type="text" maxlength="160" required placeholder="Votre message dans le livre d'or…" />
        <button type="submit" :disabled="submitting">Signer</button>
      </form>
      <ul class="gb-list">
        <li v-for="entry in guestbookEntries.slice(0, 8)" :key="entry.id">
          <span class="gb-tag" :class="entry.source">{{ entry.source === 'terminal' ? 'CLI' : 'WEB' }}</span>
          <strong>{{ entry.author }}</strong> : {{ entry.message }}
        </li>
      </ul>
    </aside>
    <NavChevrons :prev="`Exposition précédente : ${rooms[(bay + rooms.length - 1) % rooms.length]!.name}`" :next="`Exposition suivante : ${rooms[(bay + 1) % rooms.length]!.name}`" @turn="step" />

    <!-- The door is clickable in 3D; this button only shows on keyboard focus. -->
    <button class="hud go sr-focus" @click="enter()">Entrer : {{ room.name }}</button>
    <p class="sr-only" aria-live="polite">Exposition {{ bay + 1 }} sur {{ rooms.length }} : {{ room.name }}. {{ room.intro }}</p>
  </div>
</template>

<style scoped>
.gallery { position: fixed; inset: 0; font-family: 'Cormorant Garamond', Georgia, serif; color: #f6f1e7; }
.canvas { position: absolute; inset: 0; }
.hud { position: absolute; z-index: 1; }
.back { top: 16px; left: 16px; color: inherit; text-decoration: none; padding: 8px 16px; border-radius: 999px; background: #14110ecc; backdrop-filter: blur(6px); }
.guestbook-toggle { top: 16px; left: 196px; padding: 8px 16px; border-radius: 999px; background: #14110ecc; border: 1px solid #e9c86a66; backdrop-filter: blur(6px); font: 500 14px/1.3 system-ui, sans-serif; }
.guestbook-panel { top: 64px; left: 16px; width: min(360px, calc(100vw - 32px)); max-height: 70vh; overflow-y: auto; padding: 14px 16px; border-radius: 10px; background: #14110ef0; border: 1px solid #e9c86a88; backdrop-filter: blur(10px); font: 13px/1.45 system-ui, sans-serif; z-index: 4; }
.gb-head { display: flex; justify-content: space-between; align-items: center; }
.gb-head h3 { margin: 0; color: #e9c86a; font-size: 1rem; }
.gb-close { background: transparent; font-size: 1.3rem; padding: 0 6px; }
.gb-sub { margin: 2px 0 10px; opacity: 0.7; font-size: 0.78rem; }
.gb-top, .gb-list { list-style: none; margin: 0 0 10px; padding: 0; display: flex; flex-direction: column; gap: 5px; }
.gb-top li { display: flex; justify-content: space-between; padding: 4px 8px; border-radius: 6px; background: #ffffff0d; }
.gb-top strong { color: #ff6b6b; }
.gb-form { display: flex; flex-direction: column; gap: 6px; margin-bottom: 10px; }
.gb-form input { padding: 6px 10px; border-radius: 6px; border: 1px solid #ffffff2a; background: #0c0a08; color: #f6f1e7; font: inherit; }
.sr-focus:not(:focus) { width: 1px; height: 1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
.gb-form button { padding: 7px 12px; border-radius: 6px; background: #e9c86a; color: #14110e; font-weight: 600; }
.gb-list li { padding: 5px 8px; border-radius: 6px; background: #ffffff08; word-break: break-word; }
.gb-tag { display: inline-block; margin-right: 6px; padding: 1px 5px; border-radius: 4px; font-size: 0.7rem; font-weight: 700; }
.gb-tag.terminal { background: #124b5c; color: #6ef2ff; }
.gb-tag.web { background: #5a1f4a; color: #ffb3ec; }
button { font: inherit; cursor: pointer; border: none; color: inherit; }
.back:hover, .back:focus-visible, .go:hover, .go:focus-visible { outline: 2px solid #e9c86a; }
.go { bottom: 24px; left: 50%; transform: translateX(-50%); padding: 9px 22px; border-radius: 2px; background: #b8953a; color: #14110e; font-weight: 700; letter-spacing: 0.04em; }
</style>
