<script setup lang="ts">
import type { Room } from '~/data/rooms'
import { centerpiece } from '~/data/toilettes'
import { assets } from '~/data/assets'
import { loadAsset } from '~/museum/assets'
import { buildToiletRoomScene } from '~/museum/toiletRoomScene'

defineProps<{ room: Room }>()
const emit = defineEmits<{ exit: [] }>()

const back = ref(false)
const hovered = ref<'piece' | 'exit' | null>(null)
const open = ref(false)
const mouse = reactive({ x: 0, y: 0 })
const host = ref<HTMLDivElement>()
const closeBtn = ref<HTMLButtonElement>()

let targetYaw = 0
let disposed = false
onBeforeUnmount(() => {
  disposed = true
})

function turn() {
  back.value = !back.value
  targetYaw += Math.PI
  hovered.value = null
  open.value = false
}
function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') open.value = false
  else if (!open.value && ['ArrowLeft', 'ArrowRight', 'ArrowDown'].includes(e.key)) turn()
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
watch(open, (o) => {
  if (o) void nextTick(() => closeBtn.value?.focus())
})

useScene(host, ({ scene, camera, canvas }) => {
  const { holder, door, swapModel, update } = buildToiletRoomScene(scene, camera)
  const asset = assets[centerpiece.id]
  if (asset) {
    void loadAsset(asset).then(
      (m) => {
        if (!disposed) swapModel(m)
      },
      (err) => console.warn(`[assets] ${centerpiece.id}: ${asset.src} not loaded, placeholder kept`, err),
    )
  }

  canvas.addEventListener('pointermove', (e) => {
    mouse.x = e.clientX
    mouse.y = e.clientY
    hovered.value = pickAt<'piece' | 'exit'>(e, camera, [holder, door])
    canvas.style.cursor = hovered.value ? 'pointer' : 'default'
  })
  canvas.addEventListener('click', (e) => {
    const p = pickAt<'piece' | 'exit'>(e, camera, [holder, door])
    if (p === 'piece') open.value = true
    else if (p === 'exit') emit('exit')
  })

  return (t, dt) => {
    update(t, dt, targetYaw, hovered.value === 'piece' || open.value)
  }
})
</script>

<template>
  <div class="room">
    <div ref="host" class="canvas" />

    <header class="hud top">
      <h1>{{ room.name }}</h1>
      <p>{{ back ? 'Porte du hall' : centerpiece.name }}</p>
    </header>

    <footer class="hud bottom">
      <p class="hint">{{ back ? 'Cliquez sur la porte pour retourner dans le hall.' : 'Cliquez sur l’œuvre pour consulter sa fiche scientifique.' }}</p>
      <button class="chevron" :class="{ back }" :aria-label="back ? 'Se retourner vers l’œuvre' : 'Se retourner vers la porte'" @click="turn">
        <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path d="M5 9l7 7 7-7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" /></svg>
      </button>
    </footer>

    <div v-if="hovered && !open" class="tooltip" :style="{ left: mouse.x + 16 + 'px', top: mouse.y + 16 + 'px' }">
      <template v-if="hovered === 'piece'"><strong>{{ centerpiece.name }}</strong><span>{{ centerpiece.teaser }}</span></template>
      <strong v-else>Retour au hall</strong>
    </div>

    <Transition name="card">
      <div v-if="open" class="backdrop" @click.self="open = false">
        <article class="card" role="dialog" aria-modal="true" :aria-label="centerpiece.name">
          <button ref="closeBtn" class="close" aria-label="Fermer" @click="open = false">×</button>
          <header>
            <p class="ref">{{ centerpiece.reference }}</p>
            <h2>{{ centerpiece.name }}</h2>
            <p class="teaser">{{ centerpiece.teaser }}</p>
          </header>
          <div class="body">
            <section v-for="s in centerpiece.sections" :key="s.title">
              <h3>{{ s.title }}</h3>
              <p v-for="p in s.paragraphs" :key="p">{{ p }}</p>
              <table v-if="'specs' in s">
                <tr v-for="[k, v] in s.specs" :key="k"><th>{{ k }}</th><td>{{ v }}</td></tr>
              </table>
            </section>
          </div>
        </article>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.room { position: fixed; inset: 0; font-family: system-ui, sans-serif; color: #fff; --gold: #d4af37; }
.canvas { position: absolute; inset: 0; }
.hud { position: absolute; z-index: 1; left: 50%; transform: translateX(-50%); text-align: center; }
.top { top: 16px; text-shadow: 0 1px 4px #000a; pointer-events: none; }
.top h1 { margin: 0; font-size: 1.4rem; }
.top p { margin: 4px 0 0; opacity: 0.9; }
.bottom { bottom: 16px; display: flex; flex-direction: column; align-items: center; gap: 8px; }
.hint { margin: 0; text-shadow: 0 1px 4px #000; }
button { font: inherit; cursor: pointer; border: none; color: #fff; }
.chevron { width: 56px; height: 56px; border-radius: 50%; display: grid; place-items: center; background: #000a; border: 1px solid var(--gold); color: var(--gold); backdrop-filter: blur(6px); transition: transform 0.6s cubic-bezier(0.2, 0.8, 0.2, 1), background 0.2s; }
.chevron.back { transform: rotate(180deg); }
.chevron:hover, .chevron:focus-visible { background: #000d; outline: 2px solid #d4af3788; outline-offset: 3px; }
.tooltip { position: fixed; z-index: 2; pointer-events: none; display: flex; flex-direction: column; gap: 2px; max-width: 280px; padding: 8px 12px; border-radius: 8px; background: #000c; border: 1px solid #d4af3755; font-size: 0.9rem; }
.backdrop { position: fixed; inset: 0; z-index: 3; display: grid; place-items: center; padding: 16px; background: #0008; backdrop-filter: blur(3px); }
.card { position: relative; width: min(720px, 100%); max-height: min(80vh, 760px); display: flex; flex-direction: column; box-sizing: border-box; padding: 26px 28px 18px; border-radius: 6px; border: 2px solid var(--gold); outline: 1px solid #d4af3766; outline-offset: -8px;
  background: radial-gradient(ellipse at 20% 0%, #2c2520 0%, transparent 60%), linear-gradient(135deg, #17130f, #0e0c0a 60%, #1b1611); box-shadow: 0 20px 60px #000c; font-family: Georgia, 'Times New Roman', serif; line-height: 1.6; }
.card header { text-align: center; border-bottom: 1px solid #d4af3766; padding-bottom: 12px; margin: 0 24px 6px; }
.ref { margin: 0; font-size: 0.72rem; letter-spacing: 0.12em; text-transform: uppercase; color: #d4af37cc; }
.card h2 { margin: 6px 0 2px; font-size: 1.6rem; color: var(--gold); letter-spacing: 0.04em; }
.teaser { margin: 0; font-style: italic; opacity: 0.8; }
.body { overflow-y: auto; overscroll-behavior: contain; padding: 4px 10px 4px 0; }
.body h3 { margin: 18px 0 6px; font-size: 1.05rem; color: var(--gold); text-transform: uppercase; letter-spacing: 0.1em; }
.body p { margin: 0 0 10px; text-align: justify; }
table { width: 100%; border-collapse: collapse; font-size: 0.92rem; margin: 4px 0 8px; }
th, td { padding: 6px 8px; border-bottom: 1px solid #d4af3733; vertical-align: top; text-align: left; }
th { width: 42%; font-weight: normal; color: #e8d9a8; }
.close { position: absolute; top: 10px; right: 12px; width: 36px; height: 36px; border-radius: 50%; font-size: 1.4rem; line-height: 1; background: transparent; color: var(--gold); border: 1px solid #d4af3788; }
.close:hover, .close:focus-visible { background: #d4af3722; outline: none; }
.card-enter-active, .card-leave-active { transition: opacity 0.25s ease; }
.card-enter-active .card, .card-leave-active .card { transition: transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1); }
.card-enter-from, .card-leave-to { opacity: 0; }
.card-enter-from .card, .card-leave-to .card { transform: scale(0.96) translateY(12px); }
@media (prefers-reduced-motion: reduce) { .chevron, .card-enter-active .card, .card-leave-active .card { transition: none; } }
</style>
