<script setup lang="ts">
import type { Room } from '~/data/rooms'
import { cookieModel, cookieWalls, type LabCookie } from '~/data/cookies'
import { assets } from '~/data/assets'
import { loadAsset } from '~/museum/assets'
import { buildCookieLabScene, COOKIE_ROOM } from '~/museum/cookieLabScene'
import { navArrows } from '~/museum/navArrows'

const props = defineProps<{ room: Room }>()
const emit = defineEmits<{ exit: [] }>()

const DOOR = 3
const view = ref(1)
const title = (v: number) => (v === DOOR ? 'Portail de sortie' : cookieWalls[v]!)
const leftView = computed(() => (view.value + 3) % 4)
const rightView = computed(() => (view.value + 1) % 4)

const hovered = shallowRef<LabCookie | 'exit' | null>(null)
const flipped = shallowRef<LabCookie | null>(null)
const mouse = reactive({ x: 0, y: 0 })
const host = ref<HTMLDivElement>()

let targetYaw = 0
let disposed = false
let leaving = -1
onBeforeUnmount(() => {
  disposed = true
})
function turn(dir: -1 | 1) {
  view.value = (view.value + dir + 4) % 4
  targetYaw -= dir * (Math.PI / 2)
  hovered.value = null
  flipped.value = null
}
function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') flipped.value = null
  else if (e.key === 'ArrowLeft') turn(-1)
  else if (e.key === 'ArrowRight') turn(1)
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
function leave() {
  if (leaving === -1) leaving = 0
}

useScene(host, ({ scene, camera, canvas }) => {
  const th = props.room.theme
  const { portal, live, dress, update } = buildCookieLabScene(scene, camera, props.room)

  const asset = assets[cookieModel.id]
  if (asset) {
    for (const l of live) {
      void loadAsset(asset).then(
        (m) => {
          if (!disposed) dress(l, m)
        },
        (err) => console.warn(`[assets] ${cookieModel.id}: ${asset.src} not loaded, built-in cookie kept`, err),
      )
    }
  }

  scene.add(camera)
  const arrows = navArrows(camera, th.accent)
  const relabel = () => arrows.label(title(leftView.value), title(rightView.value))
  relabel()
  watch(view, relabel)
  let arrowHover: -1 | 0 | 1 = 0

  const pickables = [...arrows.objects, ...live.map((l) => l.pivot), portal]
  type Pick = LabCookie | 'exit' | -1 | 1
  canvas.addEventListener('pointermove', (e) => {
    mouse.x = e.clientX
    mouse.y = e.clientY
    const p = leaving === -1 ? pickAt<Pick>(e, camera, pickables) : null
    arrowHover = p === -1 || p === 1 ? p : 0
    hovered.value = p === 'exit' || (p && typeof p === 'object') ? (p as LabCookie | 'exit') : null
    canvas.style.cursor = p ? 'pointer' : 'default'
  })
  canvas.addEventListener('click', (e) => {
    if (leaving !== -1) return
    const p = pickAt<Pick>(e, camera, pickables)
    if (p === -1 || p === 1) {
      arrows.press(p)
      turn(p)
    } else if (p === 'exit') leave()
    else if (p) flipped.value = flipped.value === p ? null : p
    else flipped.value = null
  })

  return (t, dt) => {
    camera.rotation.y += (targetYaw - camera.rotation.y) * Math.min(1, dt * 5)
    if (leaving >= 0) {
      leaving += dt
      camera.position.z += (COOKIE_ROOM / 2 - camera.position.z) * Math.min(1, dt * 1.6)
      if (leaving > 0.9) {
        leaving = -2
        emit('exit')
      }
    } else if (leaving === -1) {
      camera.position.z += (0 - camera.position.z) * Math.min(1, dt * 2)
    }
    arrows.update(dt, arrowHover)
    update(t, dt, flipped.value, hovered.value)
  }
})
</script>

<template>
  <div class="room" :style="{ '--accent': '#' + room.theme.accent.toString(16).padStart(6, '0') }">
    <div ref="host" class="canvas" />

    <header class="hud top">
      <h1>{{ room.name }}</h1>
      <p>{{ view === DOOR ? 'Portail de sortie' : `Mur ${view + 1}/3 · ${title(view)}` }}</p>
    </header>

    <footer class="hud bottom">
      <button v-if="view === DOOR" class="exit" @click="leave()">Retour au hall</button>
      <p v-else class="hint">{{ flipped ? 'Cliquez à nouveau sur le cookie pour le retourner.' : 'Cliquez sur un cookie pour découvrir ce qui est écrit au dos.' }}</p>
    </footer>

    <div v-if="hovered && hovered !== flipped" class="tooltip" :style="{ left: mouse.x + 16 + 'px', top: mouse.y + 16 + 'px' }">
      <strong v-if="hovered === 'exit'">Retour au hall</strong>
      <template v-else><strong>{{ hovered.name }}</strong><span>{{ hovered.teaser }}</span></template>
    </div>

    <!-- The back of the cookie is a texture: screen readers get its text here. -->
    <p class="sr-only" aria-live="polite">{{ flipped ? `${flipped.name}. ${flipped.description}` : '' }}</p>
  </div>
</template>

<style scoped>
.room { position: fixed; inset: 0; font-family: system-ui, sans-serif; color: #fff; }
.canvas { position: absolute; inset: 0; }
.hud { position: absolute; z-index: 1; left: 50%; transform: translateX(-50%); text-align: center; }
.top { top: 16px; text-shadow: 0 1px 4px #000a; pointer-events: none; }
.top h1 { margin: 0; font-size: 1.4rem; }
.top p { margin: 4px 0 0; opacity: 0.9; }
.bottom { bottom: 16px; }
.hint { margin: 0; text-shadow: 0 1px 4px #000; }
button { font: inherit; cursor: pointer; border: none; border-radius: 999px; color: #fff; backdrop-filter: blur(6px); }
.exit { background: #8a2be2; font-size: 1.1rem; padding: 14px 28px; box-shadow: 0 0 24px #b04dff88; }
.exit:hover, .exit:focus-visible { background: #a347ff; outline: 2px solid #fff8; }
.tooltip { position: fixed; z-index: 2; pointer-events: none; display: flex; flex-direction: column; gap: 2px; max-width: 260px; padding: 8px 12px; border-radius: 8px; background: #000c; border: 1px solid #c8873a66; font-size: 0.9rem; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
</style>
