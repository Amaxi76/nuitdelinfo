<script setup lang="ts">
import type { Room } from '~/data/rooms'
import { artefacts } from '~/data/techLab'
import { assets } from '~/data/assets'
import { loadAsset } from '~/museum/assets'
import { buildTechLabScene, TECH_DOOR, TECH_ROOM } from '~/museum/techLabScene'

// Salle 2 — Laboratoire High-Tech. No audio in this room, on purpose.
defineProps<{ room: Room }>()
const emit = defineEmits<{ exit: [] }>()

const VIEWS = ['les vitrines de gauche', 'la table des artefacts', 'les vitrines de droite', 'le sas de sortie']
const view = ref(1)
const hovered = ref<number | 'exit' | null>(null)
const selected = ref<number | null>(null)
const current = computed(() => (selected.value === null ? null : artefacts[selected.value]!))
const mouse = reactive({ x: 0, y: 0 })
const host = ref<HTMLDivElement>()
const closeBtn = ref<HTMLButtonElement>()
watch(selected, (s) => s !== null && nextTick(() => closeBtn.value?.focus({ preventScroll: true })))
const leaving = ref(false)

let targetYaw = 0
let disposed = false
onBeforeUnmount(() => {
  disposed = true
})
function turn(dir: -1 | 1 | 2) {
  if (leaving.value || selected.value !== null) return
  view.value = (view.value + dir + 4) % 4
  targetYaw += dir === 2 ? Math.PI : -dir * (Math.PI / 2)
  hovered.value = null
}
function leave() {
  if (view.value === TECH_DOOR) leaving.value = true
}
function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') selected.value = null
  else if (selected.value !== null) return
  else if (e.key === 'ArrowLeft') turn(-1)
  else if (e.key === 'ArrowRight') turn(1)
  else if (e.key === 'ArrowDown') turn(2)
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))

useScene(host, ({ scene, camera, canvas }) => {
  const lab = buildTechLabScene(scene, camera)
  artefacts.forEach((a, i) => {
    const asset = assets[a.id]
    if (asset)
      loadAsset(asset).then(
        (m) => !disposed && lab.dress(i, m),
        (err) => console.warn(`[assets] ${a.id}: ${asset.src} not loaded, built-in model kept`, err),
      )
  })

  const pick = (e: MouseEvent) => (leaving.value || selected.value !== null ? null : pickAt<number | 'exit'>(e, camera, lab.pickables))
  canvas.addEventListener('pointermove', (e) => {
    mouse.x = e.clientX
    mouse.y = e.clientY
    const p = pick(e)
    // The door only reacts once it faces the visitor; artefacts only from the table view.
    hovered.value = p === 'exit' ? (view.value === TECH_DOOR ? p : null) : view.value === 1 ? p : null
    canvas.style.cursor = hovered.value !== null ? 'pointer' : 'default'
  })
  canvas.addEventListener('click', (e) => {
    const p = pick(e)
    if (p === 'exit') leave()
    else if (typeof p === 'number' && view.value === 1) {
      selected.value = p
      hovered.value = null
    }
  })

  let leftFor = 0
  return (t, dt) => {
    camera.rotation.y += (targetYaw - camera.rotation.y) * Math.min(1, dt * 4)
    if (leaving.value) {
      leftFor += dt
      camera.position.z += (TECH_ROOM / 2 + 1 - camera.position.z) * Math.min(1, dt * 0.9)
      if (leftFor > 1.6 && leftFor - dt <= 1.6) emit('exit')
    }
    lab.update(t, dt, typeof hovered.value === 'number' ? hovered.value : null, selected.value !== null, leaving.value)
  }
})
</script>

<template>
  <div class="room">
    <div ref="host" class="canvas" />

    <template v-if="!leaving && selected === null">
      <NavChevrons :prev="`Pivoter vers ${VIEWS[(view + 3) % 4]}`" :next="`Pivoter vers ${VIEWS[(view + 1) % 4]}`" @turn="turn" />
      <button v-if="view === TECH_DOOR" class="exit" @click="leave()">Quitter le laboratoire</button>
    </template>

    <div v-if="hovered !== null && selected === null" class="tooltip" :style="{ left: mouse.x + 16 + 'px', top: mouse.y + 16 + 'px' }">
      <strong v-if="hovered === 'exit'">Sas de sortie · retour au hall</strong>
      <template v-else><strong>{{ artefacts[hovered]!.name }}</strong><span>{{ artefacts[hovered]!.teaser }}</span></template>
    </div>

    <!-- Keyboard access to the artefacts, which are otherwise only clickable in 3D. -->
    <ul v-if="view === 1 && selected === null && !leaving" class="sr-list">
      <li v-for="(a, i) in artefacts" :key="a.id"><button class="sr-focus" @click="selected = i">Examiner : {{ a.name }}</button></li>
    </ul>

    <Transition name="split">
      <div v-if="current" class="split" role="dialog" aria-modal="true" :aria-label="current.name" @click.self="selected = null">
        <section class="stage" aria-label="Vue 3D, faire glisser pour pivoter">
          <TechArtefactViewer :id="current.id" :key="current.id" />
          <p class="hint">Faire glisser pour pivoter à 360° · molette pour zoomer</p>
        </section>
        <article class="sheet">
          <p class="kicker">Artefact {{ selected! + 1 }} / {{ artefacts.length }}</p>
          <h2>{{ current.name }}</h2>
          <h3>Époque et origine</h3>
          <p>{{ current.origin }}</p>
          <h3>Principe de fonctionnement</h3>
          <p>{{ current.principle }}</p>
          <h3>Impact culturel</h3>
          <p>{{ current.impact }}</p>
          <button ref="closeBtn" class="close" @click="selected = null">Fermer</button>
        </article>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.room { position: fixed; inset: 0; font-family: system-ui, sans-serif; color: #e8f6ff; }
.canvas { position: absolute; inset: 0; }
.exit { position: absolute; z-index: 2; left: 50%; bottom: 72px; transform: translateX(-50%); font: inherit; font-size: 1.05rem; cursor: pointer; padding: 12px 26px; border-radius: 999px; border: 1px solid #29e6ff; background: #02121acc; color: #dffcff; box-shadow: 0 0 22px #29e6ff66; backdrop-filter: blur(6px); }
.exit:hover, .exit:focus-visible { background: #053244; outline: 2px solid #fff8; }
.tooltip { position: fixed; z-index: 2; pointer-events: none; display: flex; flex-direction: column; gap: 2px; max-width: 280px; padding: 8px 12px; border-radius: 8px; background: #02060ccc; border: 1px solid #29e6ff66; font-size: 0.9rem; }
.tooltip span { color: #9fc4d4; }
.sr-list { position: absolute; margin: 0; padding: 0; list-style: none; z-index: 2; top: 16px; left: 50%; transform: translateX(-50%); }
.sr-focus { font: inherit; padding: 10px 18px; border-radius: 999px; border: 1px solid #29e6ff; background: #02121a; color: #fff; }
.sr-focus:not(:focus) { position: absolute; width: 1px; height: 1px; padding: 0; border: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

.split { position: fixed; inset: 0; z-index: 3; display: grid; grid-template-columns: 1fr 1fr; gap: 20px; padding: 28px; box-sizing: border-box; background: #00030a73; }
.stage, .sheet { position: relative; border: 1px solid #29e6ff55; border-radius: 10px; box-shadow: 0 0 40px #29e6ff22, inset 0 0 40px #29e6ff14; overflow: hidden; }
.stage { background: #03050c; }
.hint { position: absolute; left: 0; right: 0; bottom: 10px; margin: 0; text-align: center; font-size: 0.8rem; letter-spacing: 0.08em; color: #8fd8ee; pointer-events: none; }
.sheet { overflow-y: auto; overscroll-behavior: contain; padding: 36px 40px 28px; background: linear-gradient(160deg, #06101ef2, #0a0618f2); line-height: 1.6; }
.kicker { margin: 0; font-size: 0.8rem; letter-spacing: 0.16em; text-transform: uppercase; color: #29e6ff; }
.sheet h2 { margin: 6px 0 18px; padding-bottom: 14px; border-bottom: 1px solid #29e6ff44; font-size: clamp(1.8rem, 3.4vw, 2.6rem); font-weight: 500; }
.sheet h3 { margin: 20px 0 4px; font-size: 0.85rem; letter-spacing: 0.12em; text-transform: uppercase; color: #b98cff; }
.sheet p { margin: 0; color: #d8e8f2; }
.close { margin-top: 28px; font: inherit; cursor: pointer; padding: 10px 28px; border-radius: 999px; border: 1px solid #29e6ff; background: transparent; color: #dffcff; }
.close:hover, .close:focus-visible { background: #29e6ff22; outline: 2px solid #fff8; }
.split-enter-active, .split-leave-active { transition: opacity 0.3s ease; }
.split-enter-from, .split-leave-to { opacity: 0; }
@media (max-width: 800px) { .split { grid-template-columns: 1fr; grid-template-rows: 45vh 1fr; padding: 12px; gap: 12px; } .sheet { padding: 26px 22px; } }
</style>
