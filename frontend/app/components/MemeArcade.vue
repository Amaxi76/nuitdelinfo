<script setup lang="ts">
import * as THREE from 'three'
import type { Room } from '~/data/rooms'
import { memes } from '~/data/memes'
import { box } from '~/museum/architecture'
import { M } from '~/museum/materials'

// Salle 7: a giant retro arcade cabinet in a synthwave hall. The 3D hall is the three.js scene (same plumbing as
// the other rooms); the cabinet, its CRT and the cards are HTML/CSS 3D on top, so the cards stay crisp and cheap.
defineProps<{ room: Room }>()
const emit = defineEmits<{ exit: [] }>()
useHead({ link: [{ rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap' }] })

const N = memes.length
const mod = (i: number) => ((i % N) + N) % N
const pos = ref(0) // unbounded: the carousel keeps turning in the same direction past 10 → 1
const active = computed(() => mod(pos.value))
const meme = computed(() => memes[active.value]!)
// Cards at offsets −3..3 around the centre, keyed by absolute slot so Vue slides them instead of swapping them.
const slots = computed(() => [-3, -2, -1, 0, 1, 2, 3].map((k) => ({ key: pos.value + k, k, m: memes[mod(pos.value + k)]!, n: mod(pos.value + k) + 1 })))

// Centre card rotation, degrees, free on both axes.
const rx = ref(0)
const ry = ref(0)
const dragging = ref(false)
function step(n: number) {
  if (!n) return
  pos.value += n
  rx.value = ry.value = 0
}
const flip = () => {
  ry.value = Math.round(ry.value / 180) * 180 + 180
}

function slotStyle(k: number) {
  const a = Math.abs(k)
  return {
    transform: `translateX(${k * 64}%) translateZ(${-a * 170}px) rotateY(${-Math.sign(k) * Math.min(a, 1) * 30}deg) scale(${k ? 0.82 : 1.06})`,
    zIndex: 10 - a,
    visibility: a >= 3 ? ('hidden' as const) : undefined,
  }
}
const cardStyle = computed(() => {
  const r = THREE.MathUtils.degToRad
  return {
    transform: `rotateX(${rx.value}deg) rotateY(${ry.value}deg)`,
    transition: dragging.value ? 'none' : undefined,
    '--px': `${50 + 45 * Math.sin(r(ry.value))}%`,
    '--py': `${50 - 45 * Math.sin(r(rx.value))}%`,
  }
})

// Pointer: drag the centre card to spin it; click or swipe a side card to bring it to the centre.
let down = { x: 0, y: 0, lx: 0, ly: 0, k: 99 }
function onDown(e: PointerEvent, k: number) {
  ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
  down = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, k }
  dragging.value = k === 0
}
function onMove(e: PointerEvent) {
  if (!dragging.value) return
  ry.value += (e.clientX - down.lx) * 0.6
  rx.value -= (e.clientY - down.ly) * 0.6
  down.lx = e.clientX
  down.ly = e.clientY
}
function onUp(e: PointerEvent, k: number) {
  if (dragging.value) return (dragging.value = false)
  if (down.k !== k) return
  const dx = e.clientX - down.x
  step(Math.abs(dx) > 30 ? (dx < 0 ? 1 : -1) : k)
}

// Joystick: push left/right for previous/next, up/down to flip the card. Latches until it comes back to centre.
const jx = ref(0)
const jy = ref(0)
let latched = false
function stickDown(e: PointerEvent) {
  ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
  down.x = e.clientX
  down.y = e.clientY
}
function stickMove(e: PointerEvent) {
  if (!(e.currentTarget as Element).hasPointerCapture(e.pointerId)) return
  const dx = e.clientX - down.x
  const dy = e.clientY - down.y
  const l = Math.hypot(dx, dy)
  const s = Math.min(1, 24 / (l || 1))
  jx.value = dx * s
  jy.value = dy * s
  if (latched) latched = l > 8
  else if (Math.abs(dx) > 20) (step(Math.sign(dx)), (latched = true))
  else if (Math.abs(dy) > 20) (flip(), (latched = true))
}
const stickUp = () => {
  jx.value = 0
  jy.value = 0
}

// Audio: the centred card's sound plays on arrival and cuts the previous one. Mute survives card changes.
const muted = ref(false)
let stopSound = () => {}
let actx: AudioContext | undefined
// shortcut: 8-bit placeholder jingle when a meme has no `sound` file yet; delete once every sound is provided.
function jingle(i: number) {
  actx ??= new AudioContext()
  void actx.resume()
  const g = actx.createGain()
  const o = actx.createOscillator()
  o.type = 'square'
  o.connect(g).connect(actx.destination)
  const t0 = actx.currentTime
  const notes = [0, 4, 7, 12, 7, 4, 12, 16].map((s, n) => s + ((i + n) % 3 === 0 ? -5 : 0))
  notes.forEach((s, n) => o.frequency.setValueAtTime(196 * 2 ** ((i + s) / 12), t0 + n * 0.12))
  const end = t0 + notes.length * 0.12
  g.gain.setValueAtTime(0.05, t0)
  g.gain.setValueAtTime(0.05, end - 0.03)
  g.gain.linearRampToValueAtTime(0, end)
  o.start(t0)
  o.stop(end)
  return () => {
    try { o.stop() } catch {} // already ended
    g.disconnect()
  }
}
function play() {
  stopSound()
  stopSound = () => {}
  if (muted.value) return
  const m = meme.value
  if (!m.sound) return void (stopSound = jingle(active.value))
  const a = new Audio(m.sound)
  a.play().catch((err) => console.warn(`[memes] ${m.id}: ${m.sound} not played`, err))
  stopSound = () => a.pause()
}
watch(active, play)
watch(muted, play)

function onKey(e: KeyboardEvent) {
  if (e.target instanceof HTMLButtonElement && (e.key === ' ' || e.key === 'Enter')) return
  const toggleMute = () => {
    muted.value = !muted.value
  }
  const act: Record<string, () => void> = { ArrowLeft: () => step(-1), ArrowRight: () => step(1), ArrowUp: flip, ArrowDown: flip, m: toggleMute, M: toggleMute }
  act[e.key]?.()
  if (act[e.key]) e.preventDefault()
}
onMounted(() => {
  window.addEventListener('keydown', onKey)
  play() // allowed: the visitor clicked the hall door to get here
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  stopSound()
  void actx?.close()
})

// Backdrop: synthwave hall — dark glossy floor, scrolling neon grid, striped sun, neon pillars, and an RGB light
// that takes the colour of the centred meme.
const host = ref<HTMLDivElement>()
useScene(host, ({ scene, camera }) => {
  const bg = 0x0a0614
  scene.background = new THREE.Color(bg)
  scene.fog = new THREE.Fog(bg, 12, 70)
  camera.position.set(0, 1.6, 9) // walks in on arrival
  camera.rotation.x = 0.06

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: bg, roughness: 0.3, metalness: 0.6 }))
  floor.userData.noCast = true
  const grid = new THREE.GridHelper(200, 100) // 2 m cells: scrolling it by 2 m loops seamlessly
  const gridMat = grid.material as THREE.LineBasicMaterial
  gridMat.vertexColors = false
  grid.position.y = 0.01
  scene.add(floor, grid)

  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')!
  const grad = g.createLinearGradient(0, 0, 0, 256)
  grad.addColorStop(0, '#ffe14d')
  grad.addColorStop(1, '#ff2d95')
  g.fillStyle = grad
  g.beginPath()
  g.arc(128, 128, 128, 0, Math.PI * 2)
  g.fill()
  g.globalCompositeOperation = 'destination-out'
  for (let y = 140, h = 3; y < 256; y += 18, h += 2) g.fillRect(0, y, 256, h)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  const sun = new THREE.Mesh(new THREE.PlaneGeometry(34, 34), new THREE.MeshBasicMaterial({ map: tex, transparent: true, fog: false }))
  sun.position.set(0, 9, -75)
  scene.add(sun)

  for (let z = -4, i = 0; z > -64; z -= 9, i++)
    for (const s of [-1, 1]) scene.add(box(0.16, 7, 0.16, M.light(i % 2 ? 0x2ad4ff : 0xff4fd8, 2.2), s * 9, 3.5, z))

  scene.add(new THREE.HemisphereLight(0x7c5cff, 0x0a0614, 0.4))
  const rgb = new THREE.PointLight(0xffffff, 60, 30, 2)
  rgb.position.set(0, 4, 0)
  scene.add(rgb)
  const target = new THREE.Color()

  return (t, dt) => {
    camera.position.z += (4 - camera.position.z) * Math.min(1, dt * 1.5)
    grid.position.z = (t * 3) % 2
    target.set(meme.value.color)
    rgb.color.lerp(target, Math.min(1, dt * 3))
    gridMat.color.lerp(target, Math.min(1, dt * 3))
  }
})
</script>

<template>
  <div class="room" :style="{ '--c': meme.color }">
    <div ref="host" class="canvas" />

    <div class="cabinet">
      <header class="marquee"><h1>MUSÉE DES MÊMES</h1></header>

      <section class="screen" aria-roledescription="carrousel" :aria-label="room.name">
        <div class="track">
          <div
            v-for="s in slots"
            :key="s.key"
            class="slot"
            :class="{ active: s.k === 0, far: Math.abs(s.k) === 2 }"
            :style="slotStyle(s.k)"
            @pointerdown="onDown($event, s.k)"
            @pointermove="onMove"
            @pointerup="onUp($event, s.k)"
            @pointercancel="dragging = false"
          >
            <div class="float">
              <div class="card" :class="'fx-' + s.m.effect" :style="[{ '--mc': s.m.color }, s.k === 0 ? cardStyle : {}]">
                <div class="face front">
                  <div class="art" :style="s.m.image ? { backgroundImage: `url(${s.m.image})` } : undefined" />
                  <div v-if="!s.m.image" class="pop"><span class="big">{{ s.m.emoji }}</span></div>
                  <div class="fx"><span v-for="i in 8" :key="i" class="p" :style="{ '--i': i }">{{ s.m.particle }}</span></div>
                  <div class="label">
                    <h3>{{ s.m.title }}</h3>
                    <p>{{ s.m.quote }}</p>
                    <strong v-if="s.m.punchline" class="punch">{{ s.m.punchline }}</strong>
                  </div>
                  <div class="frame"><b>#{{ String(s.n).padStart(2, '0') }}</b><b>MDM</b></div>
                  <div class="holo" /><div class="glare" />
                </div>
                <div class="face back">
                  <div class="logo">MUSÉE<br>DES MÊMES</div>
                  <div class="sheet">
                    <h3>{{ s.m.title }}</h3>
                    <dl><template v-for="[k, v] in s.m.info" :key="k"><dt>{{ k }}</dt><dd>{{ v }}</dd></template></dl>
                    <p>{{ s.m.description }}</p>
                  </div>
                  <div class="frame"><b>#{{ String(s.n).padStart(2, '0') }}/{{ N }}</b><b>COLLECTOR</b></div>
                  <div class="holo" /><div class="glare" />
                </div>
                <i class="edge l" /><i class="edge r" /><i class="edge t" /><i class="edge b" />
              </div>
            </div>
          </div>
        </div>
        <p class="counter" aria-live="polite">{{ String(active + 1).padStart(2, '0') }}/{{ N }} · {{ meme.title }}</p>
      </section>

      <footer class="panel">
        <div class="stick" aria-hidden="true" @pointerdown="stickDown" @pointermove="stickMove" @pointerup="stickUp" @pointercancel="stickUp">
          <div class="ball" :style="{ transform: `translate(${jx}px, ${jy}px)` }" />
        </div>
        <div class="buttons">
          <button class="arc b1" aria-label="Mème précédent" @click="step(-1)"><span>◀</span><small>PRÉC.</small></button>
          <button class="arc b2" aria-label="Mème suivant" @click="step(1)"><span>▶</span><small>SUIV.</small></button>
          <button class="arc b3" aria-label="Retourner la carte" @click="flip"><span>⟲</span><small>RETOURNER</small></button>
          <button class="arc b4" :class="{ off: muted }" :aria-pressed="muted" :aria-label="muted ? 'Réactiver le son' : 'Couper le son'" @click="muted = !muted">
            <span>{{ muted ? '🔇' : '🔊' }}</span><small><i class="led" />{{ muted ? 'MUET' : 'SON' }}</small>
          </button>
          <button class="arc b5" aria-label="Retour au hall" @click="emit('exit')"><span>⏏</span><small>SORTIE</small></button>
        </div>
      </footer>
      <p class="hint">Glissez la carte pour la faire pivoter · ← → pour changer · ↑ pour la retourner · M pour le son</p>
    </div>
  </div>
</template>

<style scoped>
.room { position: fixed; inset: 0; overflow: hidden; color: #fff; font-family: system-ui, sans-serif; --pix: 'Press Start 2P', ui-monospace, monospace; --h: min(44vh, 400px); --w: calc(var(--h) * 0.714); --t: 8px; }
.canvas { position: absolute; inset: 0; }
button { font: inherit; color: inherit; cursor: pointer; }

/* Cabinet */
.cabinet { position: absolute; z-index: 1; left: 50%; top: 1.5vh; bottom: 0; width: min(980px, 98vw); transform: translateX(-50%); display: flex; flex-direction: column; padding: 0 22px;
  background: linear-gradient(90deg, #120a24, #1d1238 6%, #160d2c 94%, #0d071b); border-radius: 18px 18px 0 0;
  box-shadow: inset 6px 0 0 color-mix(in srgb, var(--c) 80%, transparent), inset -6px 0 0 color-mix(in srgb, var(--c) 80%, transparent), 0 0 60px color-mix(in srgb, var(--c) 35%, transparent);
  transition: box-shadow 0.6s; }
.marquee { margin: 12px -6px 10px; padding: 14px 8px; border-radius: 10px; text-align: center; border: 3px solid #2b1f4a;
  background: radial-gradient(ellipse at 50% 120%, color-mix(in srgb, var(--c) 55%, #000) 0%, #12081f 70%); box-shadow: 0 0 24px color-mix(in srgb, var(--c) 50%, transparent), inset 0 0 18px #000;
  background-image: radial-gradient(circle, #ffe9a8 1.6px, transparent 2px), radial-gradient(ellipse at 50% 120%, color-mix(in srgb, var(--c) 55%, #000) 0%, #12081f 70%); background-size: 16px 100%, 100% 100%; background-position: 8px -48%, 0 0; background-repeat: repeat-x, no-repeat; }
.marquee h1 { margin: 0; font: 400 clamp(1rem, 3.6vw, 2.2rem) / 1.3 var(--pix); letter-spacing: 0.06em; color: #fff; text-shadow: 0 0 4px #fff, 0 0 12px var(--c), 0 0 28px var(--c), 3px 3px 0 #ff2d95; animation: flicker 6s infinite; }
@keyframes flicker { 0%, 92%, 96%, 100% { opacity: 1 } 94% { opacity: 0.55 } }

/* CRT screen */
.screen { position: relative; flex: 1; min-height: 0; border-radius: 26px / 36px; overflow: hidden; border: 10px solid #07040d; outline: 3px solid #2b1f4a;
  background: radial-gradient(ellipse at 50% 40%, color-mix(in srgb, var(--c) 22%, #0b0616) 0%, #05030a 75%);
  box-shadow: inset 0 0 70px #000, inset 0 0 20px color-mix(in srgb, var(--c) 40%, transparent); transition: background 0.6s; }
.screen::before { content: ''; position: absolute; left: -50%; right: -50%; bottom: -5%; height: 55%; pointer-events: none; opacity: 0.45;
  background-image: linear-gradient(var(--c) 2px, transparent 2px), linear-gradient(90deg, var(--c) 2px, transparent 2px); background-size: 52px 52px;
  transform: perspective(260px) rotateX(62deg); transform-origin: bottom; mask-image: linear-gradient(transparent, #000 70%); animation: grid 1.1s linear infinite; }
@keyframes grid { to { background-position: 0 52px } }
.screen::after { content: ''; position: absolute; inset: 0; pointer-events: none; z-index: 20; border-radius: inherit;
  background: repeating-linear-gradient(#0000 0 2px, #0003 2px 4px), linear-gradient(160deg, #ffffff14 0%, #fff0 30%), radial-gradient(ellipse at center, #0000 60%, #000a 100%); }
.track { position: absolute; inset: 0; display: grid; place-items: center; perspective: 1300px; transform-style: preserve-3d; }
.counter { position: absolute; z-index: 21; left: 0; right: 0; bottom: 8px; margin: 0; text-align: center; font: 0.6rem var(--pix); color: var(--c); text-shadow: 0 0 6px var(--c); pointer-events: none; }

/* Cards */
.slot { grid-area: 1 / 1; width: var(--w); height: var(--h); transform-style: preserve-3d; transition: transform 0.55s cubic-bezier(0.2, 0.8, 0.2, 1); touch-action: none; cursor: pointer; }
.slot.active { cursor: grab; }
.slot.active:active { cursor: grabbing; }
.float { width: 100%; height: 100%; transform-style: preserve-3d; }
.active .float { animation: float 4s ease-in-out infinite; }
@keyframes float { 50% { transform: translateY(-8px) } }
.card { position: relative; width: 100%; height: 100%; transform-style: preserve-3d; transition: transform 0.6s cubic-bezier(0.2, 0.8, 0.2, 1); --px: 50%; --py: 50%; }
.face { position: absolute; inset: 0; border-radius: 12px; transform-style: preserve-3d; user-select: none; }
.face, .face * { backface-visibility: hidden; }
.front { transform: translateZ(calc(var(--t) / 2)); background: #0d0818; border: 3px solid var(--mc); box-shadow: 0 0 18px color-mix(in srgb, var(--mc) 60%, transparent), inset 0 0 0 2px #000; }
.back { transform: rotateY(180deg) translateZ(calc(var(--t) / 2)); border: 3px solid var(--mc);
  background: repeating-linear-gradient(45deg, #ffffff08 0 6px, #0000 6px 12px), radial-gradient(circle at 50% 30%, color-mix(in srgb, var(--mc) 45%, #12081f), #0a0612 70%); }
.slot:not(.active) .face { filter: brightness(0.7); }
.slot.far .face { filter: brightness(0.4) saturate(0.7); }
.edge { position: absolute; background: linear-gradient(var(--mc), #1b1030, var(--mc)); }
.edge.l, .edge.r { top: 6px; bottom: 6px; left: 50%; width: var(--t); margin-left: calc(var(--t) / -2); }
.edge.l { transform: rotateY(-90deg) translateZ(calc(var(--w) / 2)); }
.edge.r { transform: rotateY(90deg) translateZ(calc(var(--w) / 2)); }
.edge.t, .edge.b { left: 6px; right: 6px; top: 50%; height: var(--t); margin-top: calc(var(--t) / -2); }
.edge.t { transform: rotateX(90deg) translateZ(calc(var(--h) / 2)); }
.edge.b { transform: rotateX(-90deg) translateZ(calc(var(--h) / 2)); }

.art { position: absolute; inset: 22px 12px 34%; border-radius: 6px; background: radial-gradient(circle at 50% 45%, var(--mc), #12081f 75%) center / cover no-repeat; box-shadow: inset 0 0 0 1px #fff3, inset 0 0 30px #000a; overflow: hidden; }
.art::after { content: ''; position: absolute; inset: 0; background-image: linear-gradient(#fff1 1px, #0000 1px), linear-gradient(90deg, #fff1 1px, #0000 1px); background-size: 16px 16px; }
.pop { position: absolute; inset: 22px 12px 34%; display: grid; place-items: center; transform: translateZ(34px); pointer-events: none; }
.big { font-size: calc(var(--h) * 0.24); line-height: 1; filter: drop-shadow(0 6px 10px #000a); }
.fx { position: absolute; inset: 0; transform: translateZ(48px); pointer-events: none; }
.p { position: absolute; left: 50%; top: 36%; font-size: calc(var(--h) * 0.06); opacity: 0; translate: -50% -50%; }
.label { position: absolute; left: 12px; right: 12px; bottom: 26px; top: 67%; display: flex; flex-direction: column; justify-content: center; gap: 4px; text-align: center; transform: translateZ(22px); }
.label h3 { margin: 0; font: 400 calc(var(--h) * 0.036) / 1.35 var(--pix); color: #fff; text-shadow: 0 0 8px var(--mc), 2px 2px 0 #000; }
.label p { margin: 0; font-size: calc(var(--h) * 0.032); line-height: 1.3; color: #e9e2ff; font-style: italic; }
.punch { font: 400 calc(var(--h) * 0.03) var(--pix); color: var(--mc); text-shadow: 0 0 8px var(--mc); opacity: 0; }
.frame { position: absolute; inset: 0; display: flex; justify-content: space-between; align-items: flex-end; padding: 0 10px 6px; font: 400 calc(var(--h) * 0.022) var(--pix); color: var(--mc); border-radius: inherit; pointer-events: none;
  background: linear-gradient(var(--mc), var(--mc)) top left / 18px 3px, linear-gradient(var(--mc), var(--mc)) top left / 3px 18px, linear-gradient(var(--mc), var(--mc)) top right / 18px 3px, linear-gradient(var(--mc), var(--mc)) top right / 3px 18px;
  background-repeat: no-repeat; background-origin: content-box; padding-top: 6px; }
.frame b { font-weight: 400; }
.holo, .glare { position: absolute; inset: 0; border-radius: inherit; pointer-events: none; transform: translateZ(1px); }
.holo { opacity: 0.35; mix-blend-mode: color-dodge; background: repeating-linear-gradient(115deg, #ff0080 0%, #ffd000 6%, #00ff9d 12%, #00c3ff 18%, #b300ff 24%, #ff0080 30%) var(--px) var(--py) / 400% 400%; filter: brightness(0.7) contrast(1.5); }
.glare { mix-blend-mode: overlay; background: radial-gradient(circle at var(--px) var(--py), #fffc 0%, #fff0 50%); }
.slot:not(.active) .holo, .slot:not(.active) .glare { opacity: 0.15; }

.logo { position: absolute; top: 18px; left: 0; right: 0; text-align: center; font: 400 calc(var(--h) * 0.04) / 1.5 var(--pix); color: #fff; text-shadow: 0 0 10px var(--mc), 2px 2px 0 #ff2d95; transform: translateZ(14px); }
.sheet { position: absolute; left: 12px; right: 12px; top: 21%; bottom: 30px; padding: 10px 12px; overflow: hidden; border-radius: 6px; background: #07040dde; border: 1px solid color-mix(in srgb, var(--mc) 60%, transparent); transform: translateZ(8px); font-size: calc(var(--h) * 0.031); line-height: 1.35; }
.sheet h3 { margin: 0 0 6px; font: 400 calc(var(--h) * 0.03) / 1.4 var(--pix); color: var(--mc); }
.sheet dl { display: grid; grid-template-columns: auto 1fr; gap: 2px 8px; margin: 0 0 6px; }
.sheet dt { color: color-mix(in srgb, var(--mc) 70%, #fff); }
.sheet dd { margin: 0; }
.sheet p { margin: 0; color: #ddd6f3; }

/* Per-meme front effects, running on the centred card only */
.active .fx-explosion .p { animation: burst 1.6s cubic-bezier(0.1, 0.7, 0.3, 1) infinite calc(var(--i) * 0.06s); }
@keyframes burst { 0% { opacity: 1; transform: rotate(calc(var(--i) * 45deg)) translateY(0) scale(0.3) } 70% { opacity: 1 } 100% { opacity: 0; transform: rotate(calc(var(--i) * 45deg)) translateY(calc(var(--h) * -0.3)) scale(1.4) } }
.active .fx-explosion .big { animation: shake 0.35s infinite; }
@keyframes shake { 25% { transform: translate(3px, -2px) rotate(3deg) } 75% { transform: translate(-3px, 2px) rotate(-3deg) } }

.fx-football .p:nth-child(n + 4), .fx-chairs .p:nth-child(n + 5) { display: none; }
.active .fx-football .p { animation: kick 2.4s linear infinite calc(var(--i) * -0.8s); }
@keyframes kick { 0% { opacity: 1; transform: translate(calc(var(--w) * -0.6), calc(var(--i) * 18px - 30px)) rotate(0) } 50% { transform: translate(0, calc(var(--i) * 18px - 70px)) rotate(360deg) } 100% { opacity: 1; transform: translate(calc(var(--w) * 0.6), calc(var(--i) * 18px - 30px)) rotate(720deg) } }
.active .fx-football .big, .active .fx-cat .big { animation: dance 0.9s ease-in-out infinite; }
@keyframes dance { 0%, 100% { transform: translateY(0) rotate(-10deg) } 50% { transform: translateY(-22px) rotate(10deg) } }

.active .fx-larry .big { animation: sway 4s ease-in-out infinite; }
@keyframes sway { 50% { transform: rotate(4deg) scale(1.04) } }
.active .fx-larry .label p, .active .fx-kirk .label h3 { animation: reveal 4s steps(24) infinite; }
@keyframes reveal { 0% { clip-path: inset(0 100% 0 0) } 60%, 100% { clip-path: inset(0 0 0 0) } }

.active .fx-chairs .p { animation: march 3.2s linear infinite calc(var(--i) * -0.8s); top: 62%; }
@keyframes march { 0% { opacity: 1; transform: translateX(calc(var(--w) * -0.7)) } 25%, 75% { transform: translateX(calc(var(--w) * -0.35)) translateY(-6px) } 50% { transform: translateX(0) } 100% { opacity: 1; transform: translateX(calc(var(--w) * 0.7)) } }

.active .fx-cat .p { animation: confetti 2s ease-out infinite calc(var(--i) * 0.25s); filter: hue-rotate(calc(var(--i) * 45deg)); }
@keyframes confetti { 0% { opacity: 1; transform: translate(calc((var(--i) - 4.5) * 14px), 40px) scale(0.5) } 100% { opacity: 0; transform: translate(calc((var(--i) - 4.5) * 26px), calc(var(--h) * -0.28)) rotate(180deg) scale(1.2) } }

.fx-answer .big { font: 400 calc(var(--h) * 0.2) var(--pix); color: #fff; text-shadow: 0 0 12px var(--mc), 0 0 30px var(--mc); }
.active .fx-answer .big { animation: pulse 2.4s ease-in-out infinite; }
@keyframes pulse { 50% { transform: scale(1.12); text-shadow: 0 0 20px #fff, 0 0 50px var(--mc) } }
.active .fx-answer .p { animation: twinkle 1.8s ease-in-out infinite calc(var(--i) * 0.22s); color: #fff; }
@keyframes twinkle { 0%, 100% { opacity: 0; transform: rotate(calc(var(--i) * 45deg)) translateY(calc(var(--h) * -0.17)) scale(0.4) } 50% { opacity: 1; transform: rotate(calc(var(--i) * 45deg)) translateY(calc(var(--h) * -0.19)) scale(1) } }

.active .fx-jonathan .punch { animation: punch 4s infinite; }
@keyframes punch { 0%, 45% { opacity: 0; transform: scale(0.4) } 55% { opacity: 1; transform: scale(1.25) } 62%, 100% { opacity: 1; transform: scale(1) } }
.active .fx-jonathan .p { animation: blip 4s infinite; }
@keyframes blip { 0%, 50% { opacity: 0 } 55% { opacity: 1; transform: rotate(calc(var(--i) * 45deg)) translateY(-20px) } 80%, 100% { opacity: 0; transform: rotate(calc(var(--i) * 45deg)) translateY(calc(var(--h) * -0.22)) } }

.active .fx-boules .p { left: calc(var(--i) * 11%); animation: drop 3s cubic-bezier(0.5, 0, 0.5, 1) infinite calc(var(--i) * 0.3s); }
@keyframes drop { 0% { opacity: 0; transform: translateY(calc(var(--h) * -0.3)) } 10% { opacity: 1 } 45% { transform: translateY(calc(var(--h) * 0.2)) rotate(90deg) } 60% { transform: translateY(calc(var(--h) * 0.1)) rotate(140deg) } 75%, 90% { opacity: 1; transform: translateY(calc(var(--h) * 0.2)) rotate(180deg) } 100% { opacity: 0 } }

.active .fx-riner .pop { animation: slam 2.2s cubic-bezier(0.3, 0, 0.2, 1) infinite; }
@keyframes slam { 0% { transform: translateZ(80px) scale(1.5); opacity: 0 } 18% { transform: translateZ(34px) scale(1); opacity: 1 } 22% { transform: translateZ(34px) translateX(-4px) } 26% { transform: translateZ(34px) translateX(4px) } 30%, 100% { transform: translateZ(34px) } }
.active .fx-riner .p { animation: impact 2.2s ease-out infinite; }
@keyframes impact { 0%, 17% { opacity: 0 } 20% { opacity: 1; transform: rotate(calc(var(--i) * 45deg)) translateY(-10px) scale(0.6) } 50%, 100% { opacity: 0; transform: rotate(calc(var(--i) * 45deg)) translateY(calc(var(--h) * -0.2)) scale(1.2) } }

.fx-kirk .art { filter: grayscale(1) contrast(1.1); }
.fx-kirk .big { filter: grayscale(1); }
.active .fx-kirk .art::before { content: ''; position: absolute; inset: 0; z-index: 1; background: linear-gradient(#fff0 0%, #ffffff22 50%, #fff0 100%) 0 0 / 100% 30% no-repeat; animation: sweep 3s linear infinite; }
@keyframes sweep { from { background-position: 0 -40% } to { background-position: 0 140% } }
.active .fx-kirk .label { animation: drift 5s ease-in-out infinite; }
@keyframes drift { 50% { transform: translateZ(30px) translateY(-4px) } }

/* Control panel */
.panel { display: flex; align-items: center; justify-content: center; gap: clamp(16px, 4vw, 48px); margin: 12px -8px 0; padding: 14px 20px 18px; border-radius: 14px 14px 0 0;
  background: linear-gradient(#2b1f4a, #160d2c); border-top: 3px solid color-mix(in srgb, var(--c) 70%, #fff); box-shadow: 0 -6px 24px color-mix(in srgb, var(--c) 30%, transparent); }
.stick { position: relative; flex: none; width: 76px; height: 76px; border-radius: 50%; background: radial-gradient(circle, #000 30%, #1a1130 32%, #0a0612 70%); box-shadow: inset 0 3px 8px #000; touch-action: none; cursor: grab; display: grid; place-items: center; }
.ball { width: 38px; height: 38px; border-radius: 50%; background: radial-gradient(circle at 35% 30%, #fff 0%, #ff4f6d 25%, #9b0e2c 85%); box-shadow: 0 6px 10px #000a; transition: transform 0.15s; }
.buttons { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px 14px; }
.arc { --b: #ff4fd8; display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 0; border: none; background: none; }
.arc span { display: grid; place-items: center; width: 52px; height: 52px; border-radius: 50%; font-size: 1.2rem; background: radial-gradient(circle at 40% 30%, color-mix(in srgb, var(--b) 40%, #fff), var(--b) 45%, color-mix(in srgb, var(--b) 50%, #000)); box-shadow: 0 5px 0 color-mix(in srgb, var(--b) 40%, #000), 0 0 16px color-mix(in srgb, var(--b) 60%, transparent); transition: transform 0.08s, box-shadow 0.08s; }
.arc:active span { transform: translateY(4px); box-shadow: 0 1px 0 color-mix(in srgb, var(--b) 40%, #000), 0 0 26px var(--b); }
.arc:focus-visible { outline: none; }
.arc:focus-visible span { outline: 3px solid #fff; outline-offset: 3px; }
.arc small { display: flex; align-items: center; gap: 5px; font: 400 0.5rem var(--pix); letter-spacing: 0.05em; color: #e9e2ff; }
.b1, .b2 { --b: #2ad4ff; }
.b3 { --b: #ffc531; }
.b4 { --b: #21d07a; }
.b4.off { --b: #e8334a; }
.b5 { --b: #ff4fd8; }
.led { width: 7px; height: 7px; border-radius: 50%; background: #21ff8a; box-shadow: 0 0 6px #21ff8a; }
.off .led { background: #ff2d4a; box-shadow: 0 0 6px #ff2d4a; }
.hint { margin: 0; padding: 6px 0 8px; text-align: center; font-size: 0.75rem; color: #b9b0d6; background: #160d2c; margin-inline: -8px; }

@media (max-width: 640px) { .stick { display: none; } .arc span { width: 44px; height: 44px; } .hint { display: none; } }
@media (prefers-reduced-motion: reduce) { .face *, .float, .marquee h1, .screen::before { animation: none !important; } .punch { opacity: 1; } }
</style>
