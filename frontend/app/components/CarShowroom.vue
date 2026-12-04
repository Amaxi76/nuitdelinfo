<script setup lang="ts">
import type { Room } from '~/data/rooms'
import { assets } from '~/data/assets'
import { loadAsset } from '~/museum/assets'
import { buildCarShowroomScene, type ShowroomCar } from '~/museum/carShowroomScene'

const props = defineProps<{ room: Room }>()
const emit = defineEmits<{ exit: [] }>()

const cars: ShowroomCar[] = props.room.walls!.flatMap((w) => w.exhibits.map((exhibit) => ({ exhibit, category: w.title })))
const index = ref(0)
const car = computed(() => cars[index.value]!.exhibit)
const hovered = ref<number | 'exit' | 'tv' | null>(null)
const sheetOpen = ref(false) // the TV's content, full text, over the scene
const closeBtn = ref<HTMLButtonElement>()
watch(sheetOpen, (o) => o && nextTick(() => closeBtn.value?.focus()))
const exiting = ref(false)
const host = ref<HTMLDivElement>()
const name = (i: number) => cars[(i + cars.length) % cars.length]!.exhibit.name

let disposed = false
onBeforeUnmount(() => {
  disposed = true
})
// Filled in once the scene exists; the template calls the stable wrappers below.
let stepImpl = (_dir: -1 | 1) => {}
let leaveImpl = () => emit('exit')
const step = (dir: -1 | 1) => stepImpl(dir)
const leave = () => leaveImpl()

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') sheetOpen.value = false
  else if (sheetOpen.value) return
  else if (e.key === 'ArrowLeft') step(-1)
  else if (e.key === 'ArrowRight') step(1)
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))

useScene(host, ({ scene, camera, canvas }) => {
  const showroom = buildCarShowroomScene(scene, camera, cars)
  cars.forEach(({ exhibit }, i) => {
    const asset = assets[exhibit.id]
    if (asset)
      loadAsset(asset).then(
        (m) => !disposed && showroom.dress(i, m),
        (err) => console.warn(`[assets] ${exhibit.id}: ${asset.src} not loaded, built-in model kept`, err),
      )
  })
  stepImpl = (dir) => {
    if (exiting.value) return
    const next = (index.value + dir + cars.length) % cars.length
    if (showroom.show(next, dir)) index.value = next // a click during a swap is ignored
  }
  leaveImpl = () => {
    if (exiting.value) return
    exiting.value = true
    showroom.door.open(() => emit('exit'))
  }

  // Hold the left button on the car and move horizontally to turn it: one canvas width = one full turn.
  let dragX: number | null = null
  canvas.addEventListener('pointerdown', (e) => {
    const p = e.button === 0 && !exiting.value ? pickAt(e, camera, showroom.pickables) : null
    if (typeof p !== 'number' || !showroom.grab(p)) return
    dragX = e.clientX
    canvas.setPointerCapture(e.pointerId)
    canvas.style.cursor = 'grabbing'
  })
  const release = () => {
    if (dragX === null) return
    dragX = null
    showroom.grab(null)
    canvas.style.cursor = 'grab'
  }
  canvas.addEventListener('pointerup', release)
  canvas.addEventListener('pointercancel', release)
  canvas.addEventListener('pointermove', (e) => {
    if (dragX !== null) {
      showroom.turn(((e.clientX - dragX) / canvas.clientWidth) * Math.PI * 2)
      dragX = e.clientX
      return
    }
    hovered.value = exiting.value ? null : pickAt<number | 'exit' | 'tv'>(e, camera, showroom.pickables)
    canvas.style.cursor = hovered.value === 'exit' || hovered.value === 'tv' ? 'pointer' : typeof hovered.value === 'number' ? 'grab' : 'default'
  })
  canvas.addEventListener('click', (e) => {
    const p = pickAt(e, camera, showroom.pickables)
    if (p === 'exit') leave()
    else if (p === 'tv') sheetOpen.value = true
  })

  return (t, dt) => showroom.update(t, dt, typeof hovered.value === 'number' ? hovered.value : null, exiting.value)
})
</script>

<template>
  <div class="room">
    <div ref="host" class="canvas" />
    <NavChevrons v-if="!exiting && !sheetOpen" :prev="`Voiture précédente : ${name(index - 1)}`" :next="`Voiture suivante : ${name(index + 1)}`" @turn="step" />
    <!-- The garage door is clickable in 3D; this button only shows on keyboard focus. -->
    <button class="exit sr-focus" @click="leave()">Sortir par la porte de garage</button>
    <!-- The TV, in full: opened by clicking the screen, or from the keyboard with this button. -->
    <button v-if="!sheetOpen" class="exit sr-focus tv-open" @click="sheetOpen = true">Lire la fiche complète</button>
    <Transition name="sheet">
      <div v-if="sheetOpen" class="backdrop" @click.self="sheetOpen = false">
        <article class="sheet" role="dialog" aria-modal="true" :aria-label="car.name">
          <button ref="closeBtn" class="close" aria-label="Fermer" @click="sheetOpen = false">×</button>
          <p class="kicker">{{ cars[index]!.category }} · {{ index + 1 }} / {{ cars.length }}</p>
          <h2>{{ car.name }}</h2>
          <p class="maker">{{ [car.car?.maker, car.car?.line, car.car?.year].filter(Boolean).join(' · ') }}</p>
          <div class="cols">
            <p class="history">{{ car.description }}</p>
            <dl v-if="car.car?.specs.length">
              <template v-for="[k, v] in car.car.specs" :key="k"><dt>{{ k }}</dt><dd>{{ v }}</dd></template>
            </dl>
          </div>
          <ul v-if="car.facts.length">
            <li v-for="f in car.facts" :key="f">{{ f }}</li>
          </ul>
        </article>
      </div>
    </Transition>
    <!-- The TV screen is a texture: screen readers get its content here. -->
    <p class="sr-only" aria-live="polite">{{ car.name }}. {{ car.car?.maker }} {{ car.car?.line }}, {{ car.car?.year }}. {{ car.description }}</p>
  </div>
</template>

<style scoped>
.room { position: fixed; inset: 0; font-family: system-ui, sans-serif; color: #fff; }
.canvas { position: absolute; inset: 0; }
.exit { position: absolute; z-index: 1; bottom: 16px; left: 50%; transform: translateX(-50%); font: inherit; cursor: pointer; padding: 12px 24px; border-radius: 999px; border: 1px solid #fff6; background: #000c; color: #fff; }
.sr-focus:not(:focus) { width: 1px; height: 1px; padding: 0; border: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.tv-open { bottom: 72px; }
.backdrop { position: fixed; inset: 0; z-index: 3; display: grid; place-items: center; padding: 16px; background: #000a; backdrop-filter: blur(4px); }
.sheet { position: relative; width: min(980px, 100%); max-height: min(86vh, 900px); overflow-y: auto; overscroll-behavior: contain; box-sizing: border-box; padding: 40px 48px 32px; border-radius: 6px; border: 1px solid #ffffff26; background: #0b0c0e; box-shadow: 0 24px 80px #000c; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; line-height: 1.55; }
.kicker { margin: 0; font-size: 0.85rem; letter-spacing: 0.14em; text-transform: uppercase; color: #a3abb3; }
.sheet h2 { margin: 6px 0 4px; font-size: clamp(2rem, 4.5vw, 3.2rem); font-weight: 400; letter-spacing: -0.01em; }
.maker { margin: 0 0 22px; padding-bottom: 20px; border-bottom: 1px solid #ffffff33; font-size: 1.2rem; color: #d6dbe0; }
.cols { display: grid; grid-template-columns: 1.2fr 1fr; gap: 36px; }
.history { margin: 0; font-size: 1.12rem; color: #eef1f4; }
dl { margin: 0; display: grid; grid-template-columns: auto; gap: 2px; }
dt { margin-top: 12px; font-size: 0.8rem; letter-spacing: 0.12em; text-transform: uppercase; color: #a3abb3; }
dt:first-child { margin-top: 0; }
dd { margin: 0; font-size: 1.1rem; }
.sheet ul { margin: 26px 0 0; padding: 20px 0 0 18px; border-top: 1px solid #ffffff1f; color: #c3c9cf; }
.sheet li { margin: 6px 0; }
.close { position: absolute; top: 14px; right: 16px; width: 40px; height: 40px; border-radius: 50%; border: 1px solid #ffffff4d; background: transparent; color: #fff; font-size: 1.5rem; line-height: 1; cursor: pointer; }
.close:hover, .close:focus-visible { background: #ffffff1a; outline: none; }
.sheet-enter-active, .sheet-leave-active { transition: opacity 0.25s ease; }
.sheet-enter-active .sheet, .sheet-leave-active .sheet { transition: transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1); }
.sheet-enter-from, .sheet-leave-to { opacity: 0; }
.sheet-enter-from .sheet, .sheet-leave-to .sheet { transform: scale(0.97) translateY(10px); }
@media (max-width: 700px) { .sheet { padding: 32px 22px 22px; } .cols { grid-template-columns: 1fr; gap: 20px; } }
@media (prefers-reduced-motion: reduce) { .sheet-enter-active .sheet, .sheet-leave-active .sheet { transition: none; } }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
</style>
