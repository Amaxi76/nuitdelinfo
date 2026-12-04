<script setup lang="ts">
import * as THREE from 'three'
import type { Room } from '~/data/rooms'
import { centerpiece } from '~/data/toilettes'
import { assets } from '~/data/assets'
import { box, cyl, sign } from '~/museum/architecture'
import { loadAsset } from '~/museum/assets'
import { LIGHTING } from '~/museum/lighting'
import { M, worldUV } from '~/museum/materials'
import { buildModel, type Model } from '~/museum/models'

// Circular marble-and-gold rotunda with a single centrepiece. Fixed viewpoint: the visitor only turns 180°
// between the centrepiece (−z) and the exit door to the hall (+z wall).
const props = defineProps<{ room: Room }>()
const emit = defineEmits<{ exit: [] }>()

const R = 7 // rotunda radius, metres
const H = 5.5 // wall height; the dome starts here
const EYE = 1.6
const back = ref(false) // false: facing the centrepiece, true: facing the door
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
watch(open, (o) => o && nextTick(() => closeBtn.value?.focus()))

useScene(host, ({ scene, camera, canvas }) => {
  scene.background = new THREE.Color(0x0c0a08)
  scene.environmentIntensity = LIGHTING.env.room
  camera.rotation.order = 'YXZ'
  camera.rotation.x = -0.06
  camera.position.set(0, EYE, 5.4) // walks in on arrival, stops at z = 3.6
  const gold = M.metal(0xd4af37, 0.22)
  const marble = M.marble(0xf3eee6, 0x8a7f72, 3)

  // Shell: marble cylinder wall, slab floor, coffered dome with a glowing oculus.
  const wall = new THREE.Mesh(worldUV(new THREE.CylinderGeometry(R, R, H, 96, 1, true), 2.5), (marble as THREE.MeshStandardMaterial).clone())
  ;(wall.material as THREE.Material).side = THREE.BackSide
  wall.position.y = H / 2
  const floor = new THREE.Mesh(worldUV(new THREE.CircleGeometry(R, 96).rotateX(-Math.PI / 2), 2.5), M.floor(0xefe9df, 0x8f8578))
  const dome = new THREE.Mesh(new THREE.SphereGeometry(R, 64, 24, 0, Math.PI * 2, 0.12, Math.PI / 2 - 0.12), M.plaster(0xf2e6cf).clone())
  ;(dome.material as THREE.Material).side = THREE.BackSide
  dome.position.y = H
  const oculus = new THREE.Mesh(new THREE.CircleGeometry(R * Math.sin(0.12), 48).rotateX(Math.PI / 2), M.light(0xfff2d8, 1.3))
  oculus.position.y = H + R * Math.cos(0.12) - 0.02
  for (const m of [wall, floor, dome, oculus]) m.userData.noCast = true
  scene.add(wall, floor, dome, oculus)

  // Gold: inlaid floor rings, baseboard, chair rail, cornice, pilaster liserés, dome ribs and parallels.
  const ring = (r: number, y: number, tube: number, rotX = Math.PI / 2) => {
    const t = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 8, 128).rotateX(rotX), gold)
    t.position.y = y
    t.userData.noCast = true
    return scene.add(t)
  }
  ring(R - 0.06, 0.12, 0.08) // baseboard
  ring(R - 0.03, 1.1, 0.03) // chair rail
  ring(R - 0.1, H - 0.1, 0.14) // cornice
  ring(R - 0.05, H - 0.45, 0.03)
  for (const r of [2.2, 2.32, 4.6]) ring(r, 0.002, 0.02) // floor inlays around the pedestal
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2
    if (Math.abs(Math.sin(a)) < 0.25 && Math.cos(a) > 0) continue // keep the door's wall section clear (+z)
    const p = box(0.05, H - 1.5, 0.02, gold, Math.sin(a) * (R - 0.03), 1.1 + (H - 1.5) / 2 - 0.1, Math.cos(a) * (R - 0.03))
    p.rotation.y = a
    scene.add(p)
  }
  for (let i = 0; i < 12; i++) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(R - 0.04, 0.05, 8, 48, Math.PI / 2 - 0.12), gold)
    rib.rotation.y = (i / 12) * Math.PI * 2
    rib.position.y = H
    rib.userData.noCast = true
    scene.add(rib)
  }
  for (const phi of [0.45, 0.85, 1.2]) ring(R * Math.sin(phi), H + R * Math.cos(phi), 0.04)
  ring(R * Math.sin(0.12), H + R * Math.cos(0.12) - 0.05, 0.08) // oculus rim

  // Pedestal: stepped marble drum with gold bands.
  const ped = new THREE.Group()
  const darkMarble = M.marble(0x2a2522, 0xc9a24a, 7)
  ped.add(cyl(1.5, 1.55, 0.15, darkMarble, 0, 0.075, 0, 96), cyl(1.25, 1.3, 0.15, marble, 0, 0.225, 0, 96))
  ped.add(cyl(0.6, 0.7, 0.75, marble, 0, 0.675, 0, 96), cyl(0.75, 0.75, 0.08, darkMarble, 0, 1.09, 0, 96))
  ped.add(cyl(1.56, 1.56, 0.025, gold, 0, 0.15, 0, 96), cyl(1.31, 1.31, 0.025, gold, 0, 0.3, 0, 96), cyl(0.77, 0.77, 0.03, gold, 0, 1.06, 0, 96))
  scene.add(ped)
  const TOP = 1.13

  // Centrepiece: the built-in placeholder, swapped for the real file when data/assets.ts lists it.
  const holder = new THREE.Group()
  holder.position.y = TOP
  holder.scale.setScalar(1.7)
  holder.userData.pick = 'piece'
  holder.userData.dynamic = true
  let model: Model = buildModel[centerpiece.model]()
  holder.add(model.object)
  scene.add(holder)
  const asset = assets[centerpiece.id]
  if (asset)
    loadAsset(asset).then(
      (m) => {
        if (disposed) return
        holder.remove(model.object)
        holder.add(m.object)
        model = m
      },
      (err) => console.warn(`[assets] ${centerpiece.id}: ${asset.src} not loaded, placeholder kept`, err),
    )

  // Exit: double door of black lacquer in a gold frame, on the +z wall, a gilded "HALL" sign in its transom.
  const door = new THREE.Group()
  const lacquer = new THREE.MeshPhysicalMaterial({ color: 0x15110e, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 })
  door.add(box(2.9, 3.9, 0.35, gold, 0, 1.95, -0.1)) // frame
  for (const s of [-1, 1]) {
    door.add(box(1.18, 3.0, 0.1, lacquer, s * 0.6, 1.5, 0.1))
    door.add(box(0.9, 2.5, 0.02, gold, s * 0.6, 1.5, 0.16).add(box(0.84, 2.44, 0.03, lacquer, 0, 0, 0.005))) // gold moulding
    door.add(cyl(0.02, 0.02, 0.7, gold, s * 0.1, 1.4, 0.22, 16))
  }
  const label = sign('HALL', 1.6, 0.4, { fg: '#e8c76a', metal: true, glow: 0.3 })
  label.position.set(0, 3.42, 0.12) // in the transom, so it stays in view
  door.add(box(2.4, 0.6, 0.06, darkMarble, 0, 3.42, 0.07), label)
  door.scale.setScalar(0.75)
  door.position.z = R - 0.2
  door.rotation.y = Math.PI
  door.userData.pick = 'exit'
  scene.add(door)

  // Light: dim warm fill, a zenithal beam from the oculus, four spots converging on the pedestal, wall grazers.
  scene.add(new THREE.HemisphereLight(0xffe6c0, 0x2a2016, 0.25))
  const zenith = new THREE.SpotLight(0xfff0d6, 60, 20, 0.28, 0.6)
  zenith.position.set(0, H + R - 0.5, 0)
  zenith.target = holder
  zenith.castShadow = true
  zenith.userData.dynamicShadow = true // the shell turns under it
  zenith.shadow.mapSize.set(1024, 1024)
  scene.add(zenith)
  const spots: THREE.SpotLight[] = []
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2
    const s = new THREE.SpotLight(0xffd9a0, 30, 15, 0.32, 0.5)
    s.position.set(Math.sin(a) * 4.5, H - 0.3, Math.cos(a) * 4.5)
    s.target = holder
    spots.push(s)
    scene.add(s)
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8
    const l = new THREE.PointLight(0xffd08a, 4, 5, 2)
    l.position.set(Math.sin(a) * (R - 0.6), 0.4, Math.cos(a) * (R - 0.6))
    scene.add(l)
  }
  const doorSpot = new THREE.SpotLight(0xffe6c0, 25, 10, 0.45, 0.6)
  doorSpot.position.set(0, H - 0.3, R - 2.5)
  doorSpot.target.position.set(0, 1.8, R)
  scene.add(doorSpot, doorSpot.target)
  const glow = new THREE.PointLight(0xffd9a0, 0, 3, 2) // swells on hover: "click me"
  glow.position.set(0, TOP + 1.2, 0.8)
  scene.add(glow)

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

  let heat = 0
  return (t, dt) => {
    camera.position.z += (3.6 - camera.position.z) * Math.min(1, dt * 2)
    camera.rotation.y += (targetYaw - camera.rotation.y) * Math.min(1, dt * 3)
    const active = hovered.value === 'piece' || open.value
    heat += ((active ? 1 : 0) - heat) * Math.min(1, dt * 4)
    for (const s of spots) s.intensity = 30 + heat * 45
    zenith.intensity = 60 + 20 * Math.sin(t * 0.8) * 0.5 + heat * 40 // slow solemn breathing
    glow.intensity = heat * 6
    holder.rotation.y = Math.sin(t * 0.25) * 0.35 // gentle sway; the shell itself turns in the model
    holder.scale.setScalar(THREE.MathUtils.lerp(holder.scale.x, active ? 1.78 : 1.7, dt * 6))
    model.update?.(t, active)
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
