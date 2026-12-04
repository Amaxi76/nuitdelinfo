<script setup lang="ts">
import * as THREE from 'three'
import type { Exhibit, Room } from '~/data/rooms'
import { buildModel, type Model } from '~/museum/models'
import { loadAsset } from '~/museum/assets'
import { assets } from '~/data/assets'
import { garageDoor, redCarpet } from '~/museum/garage'
import { LIGHTING } from '~/museum/lighting'
import { navArrows } from '~/museum/navArrows'
import { plaque, presentation, wallFrame, type Fx, type Stand } from '~/museum/scenography'
import { stages } from '~/museum/stages'

const props = defineProps<{ room: Room }>()
const emit = defineEmits<{ exit: [] }>()

// Views clockwise from above: 0 left wall, 1 front wall, 2 right wall, 3 exit door (behind the entry point).
const DOOR = 3
const walls = props.room.walls! // wall-less rooms use ToiletRoom
const stage = stages[props.room.stage ?? 'classic']
const ROOM = stage.size // square room, metres
const view = ref(1)
const title = (v: number) => (v === DOOR ? 'Sortie' : walls[v]!.title)
const leftView = computed(() => (view.value + 3) % 4)
const rightView = computed(() => (view.value + 1) % 4)

const hovered = shallowRef<Exhibit | null>(null) // shallow: compared by identity with the raw exhibit in the render loop
const selected = shallowRef<Exhibit | null>(null)
const mouse = reactive({ x: 0, y: 0 })
const host = ref<HTMLDivElement>()
const likesById = ref<Record<string, number>>({})
const liking = ref(false)

async function refreshLikes() {
  try {
    const data = await $fetch<{ likes: Record<string, number> }>('/api/museum/state')
    likesById.value = data.likes
  } catch {
    // Non-blocking: 3D exhibition stays usable even if API is unavailable
  }
}

async function likeSelected() {
  if (!selected.value || liking.value) return
  liking.value = true
  try {
    const data = await $fetch<{ allLikes: Record<string, number> }>('/api/museum/like', {
      method: 'POST',
      body: { exhibitId: selected.value.id },
    })
    likesById.value = data.allLikes
  } finally {
    liking.value = false
  }
}

onMounted(() => {
  void refreshLikes()
})

let targetYaw = 0
let disposed = false
onBeforeUnmount(() => {
  disposed = true
})
let leave = () => emit('exit') // replaced once the door exists: it rolls up first
function turn(dir: -1 | 1) {
  view.value = (view.value + dir + 4) % 4
  targetYaw -= dir * (Math.PI / 2) // turning right = clockwise = negative yaw
  hovered.value = null
  selected.value = null // the sheet belongs to the wall you leave
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') selected.value = null
  else if (e.key === 'ArrowLeft') turn(-1)
  else if (e.key === 'ArrowRight') turn(1)
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))

useScene(host, ({ scene, camera, canvas }) => {
  const th = props.room.theme
  scene.background = new THREE.Color(0x111111)
  camera.position.set(0, 1.6, 3.5) // walks in from the door on arrival
  scene.environmentIntensity = LIGHTING.env.room
  const decor = stage.build(scene, props.room) // shell, light, decor of this room's interior design

  // Exit on the +z wall, facing into the room: industrial roll-up door at the end of a red carpet.
  const garage = garageDoor()
  const door = garage.object
  door.scale.setScalar(stage.doorScale)
  door.position.set(0, 0, ROOM / 2 - 0.02)
  door.rotation.y = Math.PI
  door.userData.pick = 'exit'
  scene.add(door)
  const carpetStart = Math.max(1, ROOM / 2 - 9) // out of the way when looking at the side walls
  const carpet = redCarpet(ROOM / 2 - carpetStart - 0.6 * stage.doorScale, 1.3 * stage.doorScale)
  carpet.position.z = carpetStart
  scene.add(carpet)
  leave = () => garage.open(() => emit('exit'))

  // Exhibits: each on its own stand in front of its wall. Placement, stand and effects come from
  // exhibit.display, falling back to the stage's defaults (a row of pedestals).
  type Live = { holder: THREE.Group; model: Model; exhibit: Exhibit; phase: number; fx: Fx; top: number; base: number; show: ReturnType<typeof presentation>; stand: Stand }
  const live: Live[] = []
  walls.forEach((wall, w) => {
    const { yaw, fwd, right } = wallFrame(w)
    wall.exhibits.forEach((exhibit, j) => {
      const d = exhibit.display ?? {}
      const kind = d.stand ?? 'plinth'
      const fx: Fx = { ...stage.fx(kind), ...d.fx }
      const radius = d.radius ?? 0.55
      const [side, depth] = d.at ?? [(j - (wall.exhibits.length - 1) / 2) * 2.6, 3.4]
      const pos = fwd.clone().multiplyScalar(depth).addScaledVector(right, side)

      const stand = stage.stand(kind, radius, props.room)
      stand.object.position.copy(pos)
      stand.object.rotation.y = yaw
      scene.add(stand.object)
      const show = presentation(fx, radius)
      show.object.position.set(pos.x, stand.top, pos.z)
      scene.add(show.object)
      if (stage.plaque) {
        const pl = plaque(exhibit.name, stage.plaque.style, stage.plaque.post)
        pl.position.copy(pos).addScaledVector(fwd, -0.3).addScaledVector(right, radius + 0.45) // beside the stand, never in front of the object
        pl.rotation.y = yaw
        scene.add(pl)
      }

      const model: Model = exhibit.model ? buildModel[exhibit.model]() : { object: new THREE.Group() }
      const holder = new THREE.Group().add(model.object)
      const base = d.scale ?? 1
      holder.scale.setScalar(base)
      holder.position.set(pos.x, stand.top + fx.lift, pos.z)
      holder.userData.pick = exhibit
      scene.add(holder)

      // Spotlight from the ceiling, just in front of the object, its cone sized to the stand.
      const h = stage.height - 0.1
      const spot = new THREE.SpotLight(th.light, fx.light, stage.height * 1.8, Math.min(0.75, Math.atan((radius + 0.9) / (h - stand.top))), 0.6)
      spot.castShadow = stage.shadows
      spot.userData.dynamicShadow = true // the exhibit spins under it
      spot.shadow.mapSize.set(512, 512)
      spot.position.set(pos.x - fwd.x * (radius + 0.25), h, pos.z - fwd.z * (radius + 0.25))
      spot.target = holder
      scene.add(spot)
      const entry: Live = { holder, model, exhibit, phase: j * 1.7 + w, fx, top: stand.top, base, show, stand }
      live.push(entry)
      const asset = assets[exhibit.id]
      if (asset)
        loadAsset(asset).then(
          (m) => {
            if (disposed) return
            holder.remove(entry.model.object)
            holder.add(m.object)
            entry.model = m
          },
          (err) => console.warn(`[assets] ${exhibit.id}: ${asset.src} not loaded, built-in model kept`, err),
        )
    })
  })

  // 3D arrows to the neighbouring walls, carried by the camera (it must be in the scene for them to render).
  scene.add(camera)
  const arrows = navArrows(camera, th.accent)
  const relabel = () => arrows.label(title(leftView.value), title(rightView.value))
  relabel()
  watch(view, relabel)
  let arrowHover: -1 | 0 | 1 = 0

  const pickables = [...arrows.objects, ...live.map((l) => l.holder), door]
  canvas.addEventListener('pointermove', (e) => {
    mouse.x = e.clientX
    mouse.y = e.clientY
    const p = pickAt<Exhibit | 'exit' | -1 | 1>(e, camera, pickables)
    arrowHover = p === -1 || p === 1 ? p : 0
    hovered.value = p && typeof p === 'object' ? p : null
    canvas.style.cursor = p ? 'pointer' : 'default'
  })
  canvas.addEventListener('click', (e) => {
    const p = pickAt<Exhibit | 'exit' | -1 | 1>(e, camera, pickables)
    if (p === -1 || p === 1) {
      arrows.press(p)
      turn(p)
    }
    // Use what the tooltip shows: the model may have spun out from under the cursor since the last move.
    else if (hovered.value) selected.value = hovered.value
    else if (p === 'exit') leave()
    else selected.value = null // click on empty space closes the sheet
  })

  return (t, dt) => {
    camera.position.z += (0 - camera.position.z) * Math.min(1, dt * 2)
    camera.rotation.y += (targetYaw - camera.rotation.y) * Math.min(1, dt * 5)
    garage.update(dt)
    decor?.(t)
    arrows.update(dt, arrowHover)
    for (const l of live) {
      const { fx } = l
      const active = hovered.value === l.exhibit || selected.value === l.exhibit
      const lift = fx.lift + fx.float * Math.sin(t * fx.floatSpeed + l.phase)
      l.holder.rotation.y = t * fx.spin + l.phase
      l.holder.position.y = l.top + lift
      l.holder.scale.setScalar(THREE.MathUtils.lerp(l.holder.scale.x, l.base * (active ? fx.hoverScale : 1), dt * 8))
      l.model.update?.(t, active)
      l.show.update(lift, active)
      l.stand.update?.(t)
    }
  }
})
</script>

<template>
  <div class="room" :style="{ '--accent': '#' + room.theme.accent.toString(16).padStart(6, '0') }">
    <div ref="host" class="canvas" />

    <header class="hud top">
      <h1>{{ room.name }}</h1>
      <p>{{ view === DOOR ? 'Porte de sortie' : `Mur ${view + 1}/3 · ${title(view)}` }}</p>
    </header>

    <footer class="hud bottom">
      <template v-if="view === DOOR">
        <button class="exit" @click="leave()">Retour à la galerie</button>
      </template>
      <template v-else>
        <p v-if="!selected" class="hint">Survolez un objet pour le découvrir, cliquez pour tout savoir.</p>
      </template>
    </footer>

    <div v-if="hovered && !selected" class="tooltip" :style="{ left: mouse.x + 16 + 'px', top: mouse.y + 16 + 'px' }">
      <strong>{{ hovered.name }}</strong>
      <span>{{ hovered.teaser }}</span>
    </div>

    <Transition name="sheet">
      <aside v-if="selected" :key="selected.id" class="sheet" role="dialog" :aria-label="selected.name">
        <button class="close" aria-label="Fermer" @click="selected = null">×</button>
        <h2>{{ selected.name }}</h2>
        <p class="teaser">{{ selected.teaser }}</p>
        <div class="sheet-actions">
          <button class="like-btn" :disabled="liking" @click="likeSelected">
            ♥ Coup de cœur ({{ likesById[selected.id] ?? 0 }})
          </button>
          <span class="sync-hint">Synchronisé avec le terminal curl</span>
        </div>
        <div class="body">
          <p>{{ selected.description }}</p>
          <ul>
            <li v-for="f in selected.facts" :key="f">{{ f }}</li>
          </ul>
        </div>
      </aside>
    </Transition>
  </div>
</template>

<style scoped>
.room { position: fixed; inset: 0; font-family: system-ui, sans-serif; color: #fff; }
.canvas { position: absolute; inset: 0; }
.hud { position: absolute; z-index: 1; }
.top { top: 16px; left: 50%; transform: translateX(-50%); text-align: center; text-shadow: 0 1px 4px #000a; pointer-events: none; }
.top h1 { margin: 0; font-size: 1.4rem; }
.top p { margin: 4px 0 0; opacity: 0.9; }
button { font: inherit; cursor: pointer; border: none; border-radius: 999px; padding: 10px 18px; background: #000a; color: #fff; backdrop-filter: blur(6px); }
button:hover, button:focus-visible { background: #000d; outline: 2px solid #fff8; }
.bottom { bottom: 16px; left: 50%; transform: translateX(-50%); text-align: center; }
.hint { margin: 0 0 8px; text-shadow: 0 1px 4px #000; }
.exit { background: var(--accent); font-size: 1.1rem; padding: 14px 28px; }
.tooltip { position: fixed; z-index: 2; pointer-events: none; display: flex; flex-direction: column; gap: 2px; max-width: 260px; padding: 8px 12px; border-radius: 8px; background: #000c; font-size: 0.9rem; }
.sheet { position: absolute; z-index: 3; left: 50%; bottom: 12px; transform: translateX(-50%); width: min(760px, calc(100% - 24px)); max-height: 38vh; display: flex; flex-direction: column; box-sizing: border-box; padding: 18px 22px 14px; border-radius: 14px; border: 1px solid #ffffff1a; background: #121418d9; backdrop-filter: blur(10px); box-shadow: 0 10px 40px #0008; line-height: 1.5; }
.sheet h2 { margin: 0 40px 0 0; font-size: 1.2rem; }
.sheet .teaser { margin: 2px 0 8px; opacity: 0.7; font-size: 0.9rem; }
.sheet-actions { display: flex; align-items: center; gap: 12px; margin: 0 0 10px; }
.like-btn { background: var(--accent); padding: 6px 14px; font-size: 0.88rem; font-weight: 600; }
.like-btn:disabled { opacity: 0.6; cursor: wait; }
.sync-hint { font-size: 0.78rem; opacity: 0.65; }
.sheet .body { overflow-y: auto; overscroll-behavior: contain; padding-right: 6px; }
.sheet .body p { margin: 0 0 8px; }
.sheet ul { margin: 0; padding-left: 18px; }
.sheet li { margin: 4px 0; }
.close { position: absolute; top: 10px; right: 10px; padding: 2px 11px; font-size: 1.3rem; }
.sheet-enter-active, .sheet-leave-active { transition: transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1), opacity 0.25s ease; }
.sheet-enter-from, .sheet-leave-to { transform: translate(-50%, 24px); opacity: 0; }
@media (max-width: 600px) { .sheet { bottom: 0; width: 100%; border-radius: 14px 14px 0 0; max-height: 45vh; } }
</style>
