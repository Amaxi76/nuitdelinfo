<script setup lang="ts">
import * as THREE from 'three'
import type { Exhibit, Room } from '~/data/rooms'
import { buildModel, type Model } from '~/museum/models'
import { box, column, doorway, hallShell, marble } from '~/museum/architecture'

const props = defineProps<{ room: Room }>()
const emit = defineEmits<{ exit: [] }>()

// Views clockwise from above: 0 left wall, 1 front wall, 2 right wall, 3 exit door (behind the entry point).
const DOOR = 3
const ROOM = 10 // square room, metres
const view = ref(1)
const title = (v: number) => (v === DOOR ? 'Sortie' : props.room.walls[v]!.title)
const leftView = computed(() => (view.value + 3) % 4)
const rightView = computed(() => (view.value + 1) % 4)
const currentExhibits = computed(() => (view.value === DOOR ? [] : props.room.walls[view.value]!.exhibits))

const hovered = ref<Exhibit | null>(null)
const selected = ref<Exhibit | null>(null)
const mouse = reactive({ x: 0, y: 0 })
const host = ref<HTMLDivElement>()

let targetYaw = 0
function turn(dir: -1 | 1) {
  view.value = (view.value + dir + 4) % 4
  targetYaw -= dir * (Math.PI / 2) // turning right = clockwise = negative yaw
  hovered.value = null
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') selected.value = null
  else if (selected.value) return
  else if (e.key === 'ArrowLeft') turn(-1)
  else if (e.key === 'ArrowRight') turn(1)
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))

useScene(host, ({ scene, camera, canvas }) => {
  const th = props.room.theme
  scene.background = new THREE.Color(0x111111)
  camera.position.set(0, 1.6, 3.5) // walks in from the door on arrival
  scene.add(hallShell(ROOM, 4, ROOM, th.wall, th.floor))
  scene.add(new THREE.HemisphereLight(th.light, th.floor, 1.2))

  // Shared Greek decor in the room's colours: corner columns and an accent frieze under the ceiling.
  const m = marble()
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const c = column(4, 0.25, m)
    c.position.set(x * (ROOM / 2 - 0.4), 0, z * (ROOM / 2 - 0.4))
    scene.add(c)
  }
  const accent = new THREE.MeshStandardMaterial({ color: th.accent, roughness: 0.5 })
  for (const [w, d, x, z] of [[ROOM, 0.1, 0, -ROOM / 2], [ROOM, 0.1, 0, ROOM / 2], [0.1, ROOM, -ROOM / 2, 0], [0.1, ROOM, ROOM / 2, 0]] as const) {
    scene.add(box(w, 0.3, d, accent, x, 3.6, z))
  }

  // Exit door on the +z wall, facing into the room.
  const door = doorway(th.door, th.accent, 'Sortie')
  door.position.set(0, 0, ROOM / 2 - 0.3)
  door.rotation.y = Math.PI
  door.userData.pick = 'exit'
  scene.add(door)

  // Exhibits: on pedestals in front of each wall, spread sideways.
  type Live = { holder: THREE.Group; model: Model; exhibit: Exhibit; phase: number }
  const live: Live[] = []
  props.room.walls.forEach((wall, w) => {
    const yaw = Math.PI / 2 - (w * Math.PI) / 2 // view 0 → +π/2 (looking -x), 1 → 0, 2 → -π/2
    const fwd = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw))
    const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw))
    wall.exhibits.forEach((exhibit, j) => {
      const pos = fwd.clone().multiplyScalar(3.4).addScaledVector(right, (j - (wall.exhibits.length - 1) / 2) * 2.6)
      const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 1, 32), marble(0xf6f2ea))
      pedestal.position.set(pos.x, 0.5, pos.z)
      scene.add(pedestal)

      const model = buildModel[exhibit.model]()
      const holder = new THREE.Group().add(model.object)
      holder.position.set(pos.x, 1.05, pos.z)
      holder.userData.pick = exhibit
      scene.add(holder)

      const spot = new THREE.SpotLight(th.light, 25, 6, 0.45, 0.5)
      spot.position.set(pos.x - fwd.x * 0.8, 3.9, pos.z - fwd.z * 0.8)
      spot.target = holder
      scene.add(spot)
      live.push({ holder, model, exhibit, phase: j * 1.7 + w })
    })
  })

  const pickables = [...live.map((l) => l.holder), door]
  canvas.addEventListener('pointermove', (e) => {
    mouse.x = e.clientX
    mouse.y = e.clientY
    const p = pickAt<Exhibit | 'exit'>(e, camera, pickables)
    hovered.value = p && p !== 'exit' ? p : null
    canvas.style.cursor = p ? 'pointer' : 'default'
  })
  canvas.addEventListener('click', (e) => {
    // Use what the tooltip shows: the model may have spun out from under the cursor since the last move.
    if (hovered.value) selected.value = hovered.value
    else if (pickAt(e, camera, [door]) === 'exit') emit('exit')
  })

  const doorPanel = door.userData.panel as THREE.MeshStandardMaterial
  return (t, dt) => {
    camera.position.z += (0 - camera.position.z) * Math.min(1, dt * 2)
    camera.rotation.y += (targetYaw - camera.rotation.y) * Math.min(1, dt * 5)
    doorPanel.emissiveIntensity = view.value === DOOR ? 0.2 + 0.1 * Math.sin(t * 3) : 0
    for (const l of live) {
      l.holder.rotation.y = t * 0.5 + l.phase // spin on itself
      l.holder.position.y = 1.05 + 0.05 * Math.sin(t * 1.5 + l.phase) // gentle float
      const s = THREE.MathUtils.lerp(l.holder.scale.x, hovered.value === l.exhibit || selected.value === l.exhibit ? 1.15 : 1, dt * 8)
      l.holder.scale.setScalar(s)
      l.model.update?.(t)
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

    <button class="hud nav left" @click="turn(-1)">← {{ title(leftView) }}</button>
    <button class="hud nav right" @click="turn(1)">{{ title(rightView) }} →</button>

    <footer class="hud bottom">
      <template v-if="view === DOOR">
        <button class="exit" @click="emit('exit')">Retour au hall</button>
      </template>
      <template v-else>
        <p class="hint">Survolez un objet pour le découvrir, cliquez pour tout savoir.</p>
        <div class="chips">
          <button v-for="ex in currentExhibits" :key="ex.id" @click="selected = ex" @focus="hovered = ex" @blur="hovered = null">
            {{ ex.name }}
          </button>
        </div>
      </template>
    </footer>

    <div v-if="hovered && !selected" class="tooltip" :style="{ left: mouse.x + 16 + 'px', top: mouse.y + 16 + 'px' }">
      <strong>{{ hovered.name }}</strong>
      <span>{{ hovered.teaser }}</span>
    </div>

    <aside v-if="selected" class="panel" role="dialog" aria-modal="true" :aria-label="selected.name">
      <button class="close" aria-label="Fermer" @click="selected = null">×</button>
      <h2>{{ selected.name }}</h2>
      <p>{{ selected.description }}</p>
      <ul>
        <li v-for="f in selected.facts" :key="f">{{ f }}</li>
      </ul>
    </aside>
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
.nav { top: 50%; transform: translateY(-50%); }
.left { left: 16px; }
.right { right: 16px; }
.bottom { bottom: 16px; left: 50%; transform: translateX(-50%); text-align: center; }
.hint { margin: 0 0 8px; text-shadow: 0 1px 4px #000; }
.chips { display: flex; gap: 8px; justify-content: center; }
.exit { background: var(--accent); font-size: 1.1rem; padding: 14px 28px; }
.tooltip { position: fixed; z-index: 2; pointer-events: none; display: flex; flex-direction: column; gap: 2px; max-width: 260px; padding: 8px 12px; border-radius: 8px; background: #000c; font-size: 0.9rem; }
.panel { position: absolute; z-index: 3; top: 0; right: 0; bottom: 0; width: min(420px, 100%); overflow-y: auto; padding: 32px 28px; box-sizing: border-box; background: #14161ae8; backdrop-filter: blur(8px); line-height: 1.5; }
.panel h2 { margin-top: 0; }
.panel li { margin: 6px 0; }
.close { position: absolute; top: 12px; right: 12px; padding: 4px 12px; font-size: 1.4rem; }
</style>
