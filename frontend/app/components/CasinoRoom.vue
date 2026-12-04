<script setup lang="ts">
import * as THREE from 'three'
import type { Room } from '~/data/rooms'
import { artefacts, legend, prophecy, type Plaque } from '~/data/casino'
import { box, cyl, hallShell, sign } from '~/museum/architecture'
import { LIGHTING } from '~/museum/lighting'
import { M, drawnTex } from '~/museum/materials'
import { buildModel } from '~/museum/models'
import { casinoAudio } from '~/museum/casinoAudio'
import * as BJ from '~/museum/blackjack'

// Salle 5 — Casino. Fixed viewpoint in the middle of a velvet-and-gold gaming room; chevrons turn between
// 4 views, clockwise from above as in MuseumRoom: 0 left (the old man's legend), 1 front (blackjack table),
// 2 right (artefacts showcase), 3 behind (Las Vegas exit door). Clicking the table zooms in to play.
defineProps<{ room: Room }>()
const emit = defineEmits<{ exit: [] }>()

const VIEWS = ['La Légende du Vieil Homme', 'La Grande Table de Blackjack', 'Les Artefacts de la Chance', 'Sortie']
const DOOR = 3
const TABLE = 1
type Pick = 'table' | 'legend' | 'vitrine' | 'artefacts' | 'exit' | -1 | 1
const tips: Record<string, string> = {
  table: 'Grande table de Blackjack · cliquez pour vous asseoir',
  legend: 'Le Vieil Homme du Sabot · lire la légende',
  vitrine: 'Dé holographique · cliquez pour le lancer',
  artefacts: 'Black Lotus · lire la plaque',
  exit: 'Sortie · retour au hall',
}

const view = ref(TABLE)
const playing = ref(false)
const plaque = shallowRef<Plaque | null>(null)
const hovered = ref<string | null>(null)
const mouse = reactive({ x: 0, y: 0 })
const muted = ref(false)
const dieResult = ref<{ n: number; text: string } | null>(null)
const host = ref<HTMLDivElement>()
const closeBtn = ref<HTMLButtonElement>()

const audio = casinoAudio()
watch(muted, (m) => audio.setMuted(m))
let disposed = false
// Exit: the doors swing open on their hinges, then the visitor goes back to the hall.
let doorT = -1
const leave = () => {
  if (doorT < 0) doorT = 0
}
onBeforeUnmount(() => {
  disposed = true
  audio.dispose()
})

let targetYaw = 0
function turn(dir: -1 | 1) {
  view.value = (view.value + dir + 4) % 4
  targetYaw -= dir * (Math.PI / 2)
  hovered.value = null
}
function sit() {
  if (view.value !== TABLE) return
  playing.value = true
  audio.start()
}
watch(plaque, (p) => p && nextTick(() => closeBtn.value?.focus()))

// ——— Blackjack game (rules and coach maths in museum/blackjack.ts) ———
const MIN_BET = 10
const START_BANK = 1000
const CHIPS = [10, 50, 100, 500]
type Phase = 'bet' | 'deal' | 'player' | 'dealer' | 'done'
const game = reactive({
  bank: START_BANK,
  bet: 50,
  stake: 0,
  phase: 'bet' as Phase,
  player: [] as BJ.Card[],
  dealer: [] as BJ.Card[],
  holeHidden: true,
  running: 0,
  cardsLeft: 0,
  message: 'Choisissez votre mise, puis distribuez.',
  outcome: '' as '' | 'win' | 'blackjack' | 'lose' | 'push',
})
let shoe = BJ.newShoe()
game.cardsLeft = shoe.length

// Unseen cards: the shoe plus the dealer's face-down card.
const comp = computed(() => {
  void game.cardsLeft
  const c = BJ.composition(shoe)
  const hole = game.dealer[1]
  if (hole && game.holeHidden) c[BJ.value(hole)]!++
  return c
})
const upValue = computed(() => (game.dealer[0] ? BJ.value(game.dealer[0]) : 0))
const coach = computed(() =>
  game.phase === 'player' ? BJ.advise(game.player, upValue.value, comp.value, game.player.length === 2 && game.bank >= game.stake) : null,
)
const odds = computed(() => (upValue.value && game.holeHidden ? BJ.dealerOdds(upValue.value, comp.value) : null))
const count = computed(() => BJ.counting(game.running, comp.value.reduce((a, b) => a + b, 0)))
const pScore = computed(() => BJ.score(game.player))
const dScore = computed(() => BJ.score(game.holeHidden ? game.dealer.slice(0, 1) : game.dealer))
const canBet = computed(() => game.phase === 'bet' || game.phase === 'done')
const canDouble = computed(() => game.phase === 'player' && game.player.length === 2 && game.bank >= game.stake)
const pc = (x: number) => `${(x * 100).toFixed(1)} %`
const signed = (x: number) => `${x >= 0 ? '+' : ''}${(x * 100).toFixed(1)} %`

// 3D side of the game, filled in by the scene.
let table = {
  deal: (_c: BJ.Card, _to: 'player' | 'dealer', _i: number, _up: boolean) => {},
  reveal: () => {},
  clear: () => {},
  bet: (_amount: number) => {},
  settle: (_o: 'win' | 'blackjack' | 'lose' | 'push', _pay: number) => {},
}
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function give(to: 'player' | 'dealer', faceUp = true) {
  const c = shoe.pop()!
  game.cardsLeft = shoe.length
  game[to].push(c)
  if (faceUp) game.running += BJ.hiLo(c)
  audio.card()
  table.deal(c, to, game[to].length - 1, faceUp)
  await wait(450)
}

function addBet(v: number) {
  if (canBet.value) game.bet = Math.min(game.bank, game.bet + v)
}
function clearBet() {
  if (canBet.value) game.bet = Math.min(MIN_BET, game.bank)
}
function reload() {
  game.bank = START_BANK
  game.bet = 50
  game.message = 'Le casino vous offre 1000 jetons virtuels. Aucune vraie mise ici !'
}

async function deal() {
  if (!canBet.value || game.bet < MIN_BET || game.bet > game.bank) return
  table.clear()
  game.player = []
  game.dealer = []
  game.outcome = ''
  game.message = ''
  if (shoe.length < BJ.RESHUFFLE_AT) {
    shoe = BJ.newShoe()
    game.running = 0
    game.cardsLeft = shoe.length
    game.message = 'Nouveau sabot de 6 jeux mélangé : le compte Hi-Lo repart de zéro.'
  }
  game.bank -= game.bet
  game.stake = game.bet
  table.bet(game.stake)
  audio.chips()
  game.phase = 'deal'
  game.holeHidden = true
  await give('player')
  await give('dealer')
  await give('player')
  await give('dealer', false)
  if (disposed) return
  // The dealer peeks under an ace or a ten: a blackjack ends the hand at once.
  if (BJ.isBlackjack(game.player) || BJ.isBlackjack(game.dealer)) return finish()
  game.phase = 'player'
}
async function hit() {
  if (game.phase !== 'player') return
  game.phase = 'deal'
  await give('player')
  if (pScore.value.total > 21) return finish()
  if (pScore.value.total === 21) return dealerTurn()
  game.phase = 'player'
}
async function stand() {
  if (game.phase === 'player') await dealerTurn()
}
async function double() {
  if (!canDouble.value) return
  game.bank -= game.stake
  game.stake *= 2
  table.bet(game.stake)
  audio.chips()
  game.phase = 'deal'
  await give('player')
  if (pScore.value.total > 21) return finish()
  await dealerTurn()
}
async function reveal() {
  if (!game.holeHidden) return
  game.holeHidden = false
  game.running += BJ.hiLo(game.dealer[1]!)
  table.reveal()
  audio.card()
  await wait(550)
}
async function dealerTurn() {
  game.phase = 'dealer'
  await reveal()
  while (!disposed && BJ.score(game.dealer).total < 17) await give('dealer')
  await finish()
}
async function finish() {
  await reveal()
  const p = pScore.value.total
  const d = BJ.score(game.dealer).total
  const pbj = BJ.isBlackjack(game.player)
  const dbj = BJ.isBlackjack(game.dealer)
  const s = game.stake
  let pay = 0
  let o: 'win' | 'blackjack' | 'lose' | 'push'
  if (p > 21) o = 'lose'
  else if (pbj && dbj) o = 'push'
  else if (pbj) o = 'blackjack'
  else if (dbj) o = 'lose'
  else if (d > 21 || p > d) o = 'win'
  else if (p === d) o = 'push'
  else o = 'lose'
  if (o === 'blackjack') pay = s * 2.5
  else if (o === 'win') pay = s * 2
  else if (o === 'push') pay = s
  game.bank += pay
  game.outcome = o
  game.message = {
    blackjack: `BLACKJACK ! Payé 3 pour 2 : +${pay - s} jetons.`,
    win: `${d > 21 ? 'Le croupier dépasse 21' : `${p} contre ${d}`} : vous gagnez +${pay - s} jetons.`,
    push: `Égalité (${p}) : la mise vous est rendue.`,
    lose: `${p > 21 ? `${p} : vous dépassez 21` : dbj ? 'Blackjack du croupier' : `${p} contre ${d}`}. Vous perdez ${s} jetons.`,
  }[o]
  table.settle(o, pay)
  if (o === 'win' || o === 'blackjack') audio.win(o === 'blackjack')
  else audio.chips(0.6)
  game.stake = 0
  game.phase = 'done'
  if (game.bet > game.bank) game.bet = Math.max(Math.min(MIN_BET, game.bank), Math.floor(game.bank / 10) * 10)
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    if (plaque.value) plaque.value = null
    else if (playing.value) playing.value = false
    return
  }
  if (plaque.value) return
  if (playing.value) {
    const k = e.key.toLowerCase()
    if (k === 't') hit()
    else if (k === 'r') stand()
    else if (k === 'd') double()
    else if (k === 'enter' && canBet.value) deal()
    return
  }
  if (e.key === 'ArrowLeft') turn(-1)
  else if (e.key === 'ArrowRight') turn(1)
  else if (e.key === 'ArrowDown') {
    turn(1)
    turn(1)
  }
}
const unlockAudio = () => audio.start()
onMounted(() => {
  window.addEventListener('keydown', onKey)
  window.addEventListener('pointerdown', unlockAudio, { once: true })
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  window.removeEventListener('pointerdown', unlockAudio)
})

// ——— Procedural textures ———
const texCache = new Map<string, THREE.CanvasTexture>()
function tex(key: string, w: number, h: number, paint: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
  let t = texCache.get(key)
  if (t) return t
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  paint(c.getContext('2d')!, w, h)
  t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  texCache.set(key, t)
  return t
}
const hex = (n: number) => '#' + n.toString(16).padStart(6, '0')
function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath()
  g.roundRect(x, y, w, h, r)
}

const SUITS = ['♠', '♥', '♦', '♣']
const RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'V', 'D', 'R']
const cardFace = (c: BJ.Card) =>
  tex(`card${c.rank}:${c.suit}`, 256, 358, (g, w, h) => {
    g.fillStyle = '#fbf8f0'
    g.fillRect(0, 0, w, h)
    const col = c.suit === 1 || c.suit === 2 ? '#b3121f' : '#141414'
    g.fillStyle = col
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    const corner = () => {
      g.font = 'bold 52px Georgia, serif'
      g.fillText(RANKS[c.rank]!, 34, 40)
      g.font = '42px serif'
      g.fillText(SUITS[c.suit]!, 34, 86)
    }
    corner()
    g.save()
    g.translate(w, h)
    g.rotate(Math.PI)
    corner()
    g.restore()
    if (c.rank > 10) {
      g.strokeStyle = '#c9a24a'
      g.lineWidth = 6
      g.strokeRect(64, 70, w - 128, h - 140)
      g.font = 'bold 120px Georgia, serif'
      g.fillText(RANKS[c.rank]!, w / 2, h / 2 - 20)
      g.font = '64px serif'
      g.fillText(SUITS[c.suit]!, w / 2, h / 2 + 70)
    } else {
      g.font = `${c.rank === 1 ? 190 : 150}px serif`
      g.fillText(SUITS[c.suit]!, w / 2, h / 2 + 6)
    }
  })
const cardBack = () =>
  tex('cardBack', 256, 358, (g, w, h) => {
    g.fillStyle = '#fbf8f0'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#7a0d18'
    g.fillRect(12, 12, w - 24, h - 24)
    g.strokeStyle = '#d4af37'
    g.lineWidth = 2
    for (let i = -h; i < w + h; i += 22) {
      g.beginPath()
      g.moveTo(i, 12)
      g.lineTo(i + h, h)
      g.moveTo(i + h, 12)
      g.lineTo(i, h)
      g.stroke()
    }
    g.lineWidth = 6
    g.strokeRect(22, 22, w - 44, h - 44)
  })

function chipMats(value: number) {
  const color = { 10: 0x1c4fa5, 50: 0xa51c1c, 100: 0x1a1a1a, 500: 0x5b2a86 }[value] ?? 0x167a3a
  const side = drawnTex(`bjChipSide${color}`, 128, (g, s) => {
    g.fillStyle = hex(color)
    g.fillRect(0, 0, s, s)
    g.fillStyle = '#f4ead2'
    for (let i = 0; i < 6; i++) g.fillRect((i * s) / 6, 0, s / 20, s)
  })
  const top = drawnTex(`bjChipTop${value}`, 128, (g, s) => {
    g.fillStyle = hex(color)
    g.fillRect(0, 0, s, s)
    g.strokeStyle = '#f4ead2'
    g.lineWidth = 10
    g.setLineDash([14, 14])
    g.beginPath()
    g.arc(s / 2, s / 2, s * 0.43, 0, Math.PI * 2)
    g.stroke()
    g.fillStyle = '#f4ead2'
    g.font = `bold ${s * 0.3}px Georgia`
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(String(value), s / 2, s / 2)
  })
  const sideMat = new THREE.MeshStandardMaterial({ map: side, roughness: 0.35 })
  const topMat = new THREE.MeshStandardMaterial({ map: top, roughness: 0.35 })
  return [sideMat, topMat, topMat]
}

// Black Lotus card face: our own drawing of the legendary card, gold border.
const lotusFace = () =>
  tex('blackLotus', 512, 716, (g, w, h) => {
    g.fillStyle = '#0b0b0b'
    roundRect(g, 0, 0, w, h, 26)
    g.fill()
    g.strokeStyle = '#d4af37'
    g.lineWidth = 8
    roundRect(g, 10, 10, w - 20, h - 20, 20)
    g.stroke()
    const frame = g.createLinearGradient(0, 0, w, h)
    frame.addColorStop(0, '#8a8478')
    frame.addColorStop(1, '#5a554c')
    g.fillStyle = frame
    g.fillRect(30, 30, w - 60, h - 60)
    // Title bar
    g.fillStyle = '#d9d2c0'
    g.fillRect(44, 44, w - 88, 52)
    g.fillStyle = '#111'
    g.font = 'bold 34px Georgia, serif'
    g.textBaseline = 'middle'
    g.fillText('Black Lotus', 58, 71)
    g.beginPath()
    g.arc(w - 74, 70, 18, 0, Math.PI * 2)
    g.fillStyle = '#c9c3b5'
    g.fill()
    g.fillStyle = '#111'
    g.textAlign = 'center'
    g.fillText('0', w - 74, 71)
    // Art: a black lotus glowing in the dark
    const ax = 48, ay = 108, aw = w - 96, ah = 300
    const sky = g.createRadialGradient(w / 2, ay + ah * 0.55, 10, w / 2, ay + ah * 0.55, aw * 0.7)
    sky.addColorStop(0, '#6b3fa0')
    sky.addColorStop(0.4, '#2a1440')
    sky.addColorStop(1, '#050208')
    g.fillStyle = sky
    g.fillRect(ax, ay, aw, ah)
    g.save()
    g.beginPath()
    g.rect(ax, ay, aw, ah)
    g.clip()
    g.translate(w / 2, ay + ah * 0.62)
    for (const [n, len, wid, tilt] of [[9, 120, 34, 0.1], [7, 95, 30, 0.3], [5, 65, 24, 0.5]] as const)
      for (let i = 0; i < n; i++) {
        const a = Math.PI + (i / (n - 1)) * Math.PI
        g.save()
        g.rotate(a + Math.PI / 2 + (i - (n - 1) / 2) * tilt * 0.05)
        g.beginPath()
        g.moveTo(0, 0)
        g.quadraticCurveTo(wid, -len * 0.5, 0, -len)
        g.quadraticCurveTo(-wid, -len * 0.5, 0, 0)
        g.fillStyle = '#0a0a0e'
        g.fill()
        g.strokeStyle = '#b98be8'
        g.lineWidth = 2
        g.stroke()
        g.restore()
      }
    g.fillStyle = '#e8c76a'
    g.beginPath()
    g.arc(0, -6, 12, 0, Math.PI * 2)
    g.fill()
    g.restore()
    // Type line and rules text
    g.textAlign = 'left'
    g.fillStyle = '#d9d2c0'
    g.fillRect(44, 418, w - 88, 44)
    g.fillStyle = '#111'
    g.font = 'bold 26px Georgia, serif'
    g.fillText('Artefact', 58, 441)
    g.fillStyle = '#e9e3d3'
    g.fillRect(48, 474, w - 96, 180)
    g.fillStyle = '#111'
    g.font = '25px Georgia, serif'
    const lines = ['Engagez, sacrifiez le Black Lotus :', 'ajoutez trois manas', "d'une même couleur."]
    lines.forEach((l, i) => g.fillText(l, 66, 516 + i * 34))
    g.font = 'italic 19px Georgia, serif'
    g.fillStyle = '#444'
    g.fillText('« Sa fleur ne s’ouvre qu’une fois. »', 66, 630)
    g.fillStyle = '#ddd'
    g.font = '15px Georgia, serif'
    g.fillText("Illus. Nexus Museum · 1993", 52, h - 40)
  })
const magicBack = () =>
  tex('magicBack', 256, 358, (g, w, h) => {
    g.fillStyle = '#0b0b0b'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#5a3618'
    g.fillRect(12, 12, w - 24, h - 24)
    g.fillStyle = '#2a170a'
    g.beginPath()
    g.ellipse(w / 2, h / 2, w * 0.36, h * 0.4, 0, 0, Math.PI * 2)
    g.fill()
    g.strokeStyle = '#d4af37'
    g.lineWidth = 4
    g.stroke()
  })

// Holographic foil: a rainbow that slides with the viewing angle, drawn additively over the card.
const foilMaterial = () =>
  new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec2 vUv; varying float vFacing;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vec3 n = normalize(mat3(modelMatrix) * normal);
        vFacing = dot(n, normalize(cameraPosition - wp.xyz));
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */ `
      uniform float time; varying vec2 vUv; varying float vFacing;
      void main() {
        float h = fract(vUv.x * 0.7 + vUv.y * 1.2 + vFacing * 2.5 + time * 0.06);
        vec3 rainbow = 0.5 + 0.5 * cos(6.2831 * (h + vec3(0.0, 0.33, 0.67)));
        float bands = 0.55 + 0.45 * sin((vUv.x - vUv.y) * 38.0 + time * 1.5);
        float sweep = smoothstep(0.25, 0.0, abs(fract(vUv.x + vUv.y * 0.5 - time * 0.15) - 0.5));
        gl_FragColor = vec4(rainbow * (0.16 * bands + 0.35 * sweep), 1.0);
      }`,
  })

// Casino carpet: deep red, gold lozenges and teal rings, repeated across the floor.
const carpetTex = () => {
  const t = drawnTex('casinoCarpet', 512, (g, s) => {
    g.fillStyle = '#5a0d16'
    g.fillRect(0, 0, s, s)
    const q = s / 2
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++) {
        const cx = q * i + q / 2
        const cy = q * j + q / 2
        g.strokeStyle = '#d4af37'
        g.lineWidth = 6
        g.beginPath()
        g.moveTo(cx, cy - q * 0.45)
        g.lineTo(cx + q * 0.45, cy)
        g.lineTo(cx, cy + q * 0.45)
        g.lineTo(cx - q * 0.45, cy)
        g.closePath()
        g.stroke()
        g.strokeStyle = '#137a6a'
        g.lineWidth = 8
        g.beginPath()
        g.arc(cx, cy, q * 0.2, 0, Math.PI * 2)
        g.stroke()
        g.fillStyle = '#e8c76a'
        g.beginPath()
        g.arc(cx, cy, q * 0.06, 0, Math.PI * 2)
        g.fill()
        g.fillStyle = '#1b0a0d'
        for (const [dx, dy] of [[0, 0], [q, 0], [0, q], [q, q]] as const) {
          g.beginPath()
          g.arc(q * i + dx, q * j + dy, q * 0.1, 0, Math.PI * 2)
          g.fill()
        }
      }
  })
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(2, 2)
  return t
}

// Blackjack felt: the table is a half disc, its straight edge (dealer side) through the texture's centre.
const FELT_R = 1.9
const feltTex = () =>
  drawnTex('bjFelt', 1024, (g, s) => {
    const c = s / 2
    const px = c / FELT_R // pixels per metre
    const grad = g.createRadialGradient(c, c + 1.0 * px, 40, c, c, c)
    grad.addColorStop(0, '#22804a')
    grad.addColorStop(1, '#0c3a1f')
    g.fillStyle = grad
    g.fillRect(0, 0, s, s)
    const arcText = (text: string, r: number, font: string) => {
      g.font = font
      g.fillStyle = '#e8c76a'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      let a = Math.PI / 2 + g.measureText(text).width / r / 2
      for (const ch of text) {
        const cw = g.measureText(ch).width
        a -= cw / (2 * r)
        g.save()
        g.translate(c + r * Math.cos(a), c + r * Math.sin(a))
        g.rotate(a - Math.PI / 2)
        g.fillText(ch, 0, 0)
        g.restore()
        a -= cw / (2 * r)
      }
    }
    arcText('LE BLACKJACK PAIE 3 POUR 2', 0.95 * px, 'bold 34px Georgia, serif')
    arcText('LE CROUPIER TIRE JUSQU’À 16 ET RESTE À 17', 0.83 * px, '22px Georgia, serif')
    g.strokeStyle = '#d4af37'
    g.lineWidth = 4
    g.beginPath()
    g.arc(c, c, 1.34 * px, Math.PI * 0.2, Math.PI * 0.8)
    g.stroke()
    g.lineWidth = 5
    g.beginPath()
    g.arc(c, c + 1.5 * px, 0.14 * px, 0, Math.PI * 2)
    g.stroke()
    g.font = '18px Georgia, serif'
    g.fillStyle = '#e8c76a'
    g.fillText('MISE', c, c + 1.5 * px + 0.2 * px)
  })

// ——— Scene ———
const S = 14 // square room, metres
const H = 5
const EYE = 1.6
const TZ = -4.4 // straight (dealer) edge of the blackjack table
const FY = 0.91 // felt height
const CENTER = new THREE.Vector3(0, EYE, 0)
const ZOOM = new THREE.Vector3(0.4, 2.15, -2.0)

useScene(host, ({ scene, camera, canvas }) => {
  scene.background = new THREE.Color(0x070405)
  scene.environmentIntensity = LIGHTING.env.room * 0.6
  camera.rotation.order = 'YXZ'
  camera.position.set(0, EYE, 3.5) // walks in from the door on arrival
  const gold = M.metal(0xd4af37, 0.22)
  const neonRed = M.light(0xff2240, 2.6)
  const neonGold = M.light(0xffb830, 2.2)
  const darkWood = M.wood(0x2a140c)

  // Shell: dark wood walls, carpet, dark ceiling with a gold neon ring.
  const carpet = new THREE.MeshStandardMaterial({ map: carpetTex(), roughness: 0.95 })
  scene.add(hallShell(S, H, S, darkWood, carpet, M.plaster(0x1a0e10)))
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.04, 8, 96).rotateX(Math.PI / 2), neonGold)
  ring.position.y = H - 0.06
  scene.add(ring)

  // Walls: velvet panels, red and emerald alternating, in gold frames; gold neon pilasters, red neon cornice.
  for (let k = 0; k < 4; k++) {
    const w = new THREE.Group()
    w.rotation.y = [0, Math.PI / 2, Math.PI, -Math.PI / 2][k]! // front (−z), left (−x), back (+z), right (+x)
    const z = -S / 2 + 0.03
    w.add(box(S, 0.12, 0.04, gold, 0, 0.06, z + 0.02), box(S, 0.06, 0.06, gold, 0, 1.0, z + 0.03), box(S, 0.18, 0.08, gold, 0, H - 0.12, z + 0.04))
    w.add(box(S, 0.035, 0.035, neonRed, 0, H - 0.3, z + 0.06))
    const n = 5
    const pw = S / n
    for (let i = 0; i < n; i++) {
      const x = -S / 2 + pw * (i + 0.5)
      if (k === 2 && Math.abs(x) < 2) continue // the exit door
      const ph = 2.6
      const py = 1.15 + ph / 2
      w.add(box(pw - 0.6, ph, 0.04, M.velvet((i + k) % 2 ? 0x0c4a2c : 0x6e0b16), x, py, z + 0.02))
      for (const sx of [-1, 1]) w.add(box(0.05, ph + 0.05, 0.05, gold, x + (sx * (pw - 0.6)) / 2, py, z + 0.05))
      for (const sy of [-1, 1]) w.add(box(pw - 0.55, 0.05, 0.05, gold, x, py + (sy * ph) / 2, z + 0.05))
      if (i > 0) w.add(box(0.03, 2.8, 0.03, neonGold, x - pw / 2, 1.05 + 1.4, z + 0.05))
    }
    scene.add(w)
  }

  // Light: dim fill, then each point of interest gets its own pool of light.
  scene.add(new THREE.HemisphereLight(0xffd9b0, 0x200810, 0.35))
  for (const [x, z] of [[-6, -6], [6, -6], [-6, 6], [6, 6]] as const) {
    const l = new THREE.PointLight(0xff2a40, 6, 6, 2)
    l.position.set(x * 0.95, H - 0.6, z * 0.95)
    scene.add(l)
  }

  // ——— Background tables, for depth ———
  const lamp = (x: number, z: number, y = 2.6, power = 8) => {
    const g = new THREE.Group()
    g.add(cyl(0.008, 0.008, H - y, gold, 0, (H - y) / 2 + 0.1, 0, 6))
    g.add(cyl(0.18, 0.4, 0.22, M.matte(0x0d3a22, 0.4), 0, 0, 0, 32))
    const bulb = new THREE.Mesh(new THREE.CircleGeometry(0.36, 32).rotateX(Math.PI / 2), M.light(0xffe2b0, 1.4))
    bulb.position.y = -0.11
    g.add(bulb)
    g.position.set(x, y, z)
    const l = new THREE.PointLight(0xffd9a0, power, 5, 2)
    l.position.set(x, y - 0.3, z)
    scene.add(g, l)
  }
  const pokerTable = (x: number, z: number, rot: number) => {
    const g = new THREE.Group()
    g.add(cyl(0.25, 0.4, 0.75, darkWood, 0, 0.375, 0, 24))
    const top = cyl(0.9, 0.9, 0.08, M.velvet(0x12603a), 0, 0.8, 0, 48)
    top.scale.x = 1.6
    const rail = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.06, 10, 64).rotateX(Math.PI / 2), M.matte(0x2a120a, 0.5))
    rail.scale.x = 1.6
    rail.position.y = 0.84
    g.add(top, rail)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2
      const mats = chipMats(CHIPS[i % 4]!)
      for (let k = 0; k < 3 + ((i * 7) % 6); k++) g.add(new THREE.Mesh(chipGeo, mats).translateX(Math.cos(a) * 1.05).translateZ(Math.sin(a) * 0.6).translateY(0.85 + k * 0.013))
      const card = new THREE.Mesh(cardGeo, [cardEdge, cardEdge, cardBackMat, cardBackMat, cardEdge, cardEdge])
      card.position.set(Math.cos(a) * 0.7, 0.845, Math.sin(a) * 0.38)
      card.rotation.y = a
      g.add(card)
    }
    g.position.set(x, 0, z)
    g.rotation.y = rot
    scene.add(g)
    lamp(x, z, 2.7, 6)
  }
  const chipGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.012, 32)
  const cardGeo = new THREE.BoxGeometry(0.16, 0.003, 0.224)
  const cardEdge = M.matte(0xf4f1ea, 0.5)
  const cardBackMat = new THREE.MeshStandardMaterial({ map: cardBack(), roughness: 0.5 })
  pokerTable(4.8, -4.6, 0.6)
  pokerTable(-4.8, 4.8, 0.4)
  pokerTable(4.8, 4.8, -0.4)
  // Roulette table in the front-left corner.
  const rt = new THREE.Group()
  rt.add(box(2.4, 0.75, 1.1, darkWood, 0, 0.375, 0))
  const layout = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 0.8).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({
      roughness: 0.9,
      map: tex('rouletteLayout', 768, 384, (g, w, h) => {
        g.fillStyle = '#145c33'
        g.fillRect(0, 0, w, h)
        const cw = w / 13
        const ch = h / 3
        g.font = 'bold 30px Georgia'
        g.textAlign = 'center'
        g.textBaseline = 'middle'
        const red = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]
        for (let col = 0; col < 12; col++)
          for (let row = 0; row < 3; row++) {
            const n = col * 3 + (3 - row)
            g.fillStyle = red.includes(n) ? '#a51c1c' : '#141414'
            g.fillRect(cw * (col + 1) + 3, ch * row + 3, cw - 6, ch - 6)
            g.fillStyle = '#f4ead2'
            g.fillText(String(n), cw * (col + 1.5), ch * (row + 0.5))
          }
        g.fillStyle = '#167a3a'
        g.fillRect(3, 3, cw - 6, h - 6)
        g.fillStyle = '#f4ead2'
        g.fillText('0', cw / 2, h / 2)
      }),
    }),
  )
  layout.position.set(0.35, 0.752, 0)
  rt.add(layout)
  const wheel = buildModel.roulette()
  wheel.object.scale.setScalar(1.1)
  wheel.object.position.set(-0.75, 0.75 - 0.33, 0)
  rt.add(wheel.object)
  rt.position.set(-4.8, 0, -4.8)
  rt.rotation.y = -0.6
  scene.add(rt)
  lamp(-4.8, -4.8, 2.7, 6)

  // ——— Front: the great blackjack table ———
  const bj = new THREE.Group()
  bj.add(new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.05, 0.14, 64, 1, false, -Math.PI / 2, Math.PI), M.wood(0x4a2414)).translateY(FY - 0.08))
  bj.add(box(4.1, 0.14, 0.12, M.wood(0x4a2414), 0, FY - 0.08, -0.06))
  const felt = new THREE.Mesh(new THREE.CircleGeometry(FELT_R, 64, Math.PI, Math.PI).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: feltTex(), roughness: 0.95 }))
  felt.position.y = FY
  bj.add(felt)
  bj.add(new THREE.Mesh(new THREE.TorusGeometry(1.97, 0.08, 12, 64, Math.PI).rotateX(Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0x2a0f08, roughness: 0.45, clearcoat: 0.6 })).translateY(FY + 0.02))
  bj.add(cyl(0.3, 0.5, FY - 0.15, M.wood(0x4a2414), 0, (FY - 0.15) / 2, 0.9, 32), cyl(0.7, 0.7, 0.05, gold, 0, 0.025, 0.9, 48))
  // Dealer's chip tray, shoe and discard holder.
  bj.add(box(0.96, 0.05, 0.24, M.wood(0x2a140c), 0, FY + 0.025, 0.16))
  CHIPS.concat(CHIPS).forEach((v, i) => {
    const row = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.2, 24).rotateX(Math.PI / 2), chipMats(v))
    row.position.set(-0.4 + i * 0.114, FY + 0.06, 0.16)
    bj.add(row)
  })
  const shoeBody = box(0.2, 0.13, 0.32, M.matte(0x3a0a10, 0.4), 0.98, FY + 0.065, 0.3)
  shoeBody.rotation.y = -0.4
  shoeBody.add(box(0.13, 0.08, 0.26, cardEdge, 0, 0.03, 0), box(0.21, 0.02, 0.33, gold, 0, 0.07, 0))
  const discard = box(0.16, 0.12, 0.22, M.matte(0x3a0a10, 0.4), -0.98, FY + 0.06, 0.3)
  discard.rotation.y = 0.4
  bj.add(shoeBody, discard)
  bj.position.z = TZ
  bj.userData.pick = 'table'
  scene.add(bj)
  // Long green lamp over the table, with gold trim.
  const bjLamp = box(1.8, 0.18, 0.5, M.matte(0x0d3a22, 0.35), 0, 2.45, TZ + 0.75)
  bjLamp.add(box(1.82, 0.03, 0.52, gold, 0, 0.09, 0), new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.42).rotateX(Math.PI / 2), M.light(0xfff0d0, 1.5)).translateY(-0.095))
  bjLamp.add(cyl(0.008, 0.008, H - 2.45, gold, -0.7, (H - 2.45) / 2, 0, 6), cyl(0.008, 0.008, H - 2.45, gold, 0.7, (H - 2.45) / 2, 0, 6))
  scene.add(bjLamp)
  const bjSpot = new THREE.SpotLight(0xffe6c0, 80, 10, 0.55, 0.45)
  bjSpot.position.set(0, 4.6, TZ + 2.4)
  bjSpot.target.position.set(0, FY, TZ + 0.8)
  bjSpot.castShadow = true
  bjSpot.userData.dynamicShadow = true // cards and chips move under it
  bjSpot.shadow.mapSize.set(1024, 1024)
  scene.add(bjSpot, bjSpot.target)
  const winLight = new THREE.PointLight(0xffc24a, 0, 4, 2)
  winLight.position.set(0, FY + 0.8, TZ + 1.2)
  scene.add(winLight)
  const tableSign = sign('BLACKJACK', 3.2, 0.6, { fg: '#ff3b4e', glow: LIGHTING.textGlow, font: `700 SIZEpx 'Didot', Georgia, serif` })
  tableSign.position.set(0, 4.2, -S / 2 + 0.1)
  scene.add(tableSign, box(3.5, 0.035, 0.035, neonGold, 0, 4.52, -S / 2 + 0.1), box(3.5, 0.035, 0.035, neonGold, 0, 3.88, -S / 2 + 0.1))

  // Cards and chips in play: everything slides to a target, some vanish on arrival.
  const SHOE = new THREE.Vector3(0.95, FY + 0.15, TZ + 0.3)
  const DISCARD = new THREE.Vector3(-0.98, FY + 0.12, TZ + 0.3)
  const CIRCLE = new THREE.Vector3(0, FY, TZ + 1.5)
  const BANK = new THREE.Vector3(0.75, FY, TZ + 1.75)
  const TRAY = new THREE.Vector3(0, FY + 0.06, TZ + 0.16)
  type Mover = { o: THREE.Object3D; to: THREE.Vector3; rz: number; speed: number; kill: boolean }
  const movers = new Set<Mover>()
  const live = new THREE.Group()
  live.userData.dynamic = true
  scene.add(live)
  const move = (o: THREE.Object3D, to: THREE.Vector3, o2: Partial<Mover> = {}) => {
    for (const m of movers) if (m.o === o) movers.delete(m)
    movers.add({ o, to: to.clone(), rz: o2.rz ?? o.rotation.z, speed: o2.speed ?? 7, kill: o2.kill ?? false })
  }
  const cards: { mesh: THREE.Mesh; to: 'player' | 'dealer'; i: number }[] = []
  const slot = (to: 'player' | 'dealer', i: number) => new THREE.Vector3(-0.09 + i * 0.17 - (to === 'dealer' ? 0.08 : 0), FY + 0.003 + i * 0.002, TZ + (to === 'dealer' ? 0.46 : 1.18))
  let betStack: THREE.Group | null = null
  const stack = (amount: number, at: THREE.Vector3) => {
    const g = new THREE.Group()
    let n = 0
    for (const v of [...CHIPS].reverse())
      while (amount >= v) {
        amount -= v
        const c = new THREE.Mesh(chipGeo, chipMats(v))
        const col = Math.floor(n / 14)
        c.position.set(col * 0.1 + (Math.random() - 0.5) * 0.004, 0.006 + (n % 14) * 0.0125, (Math.random() - 0.5) * 0.004)
        g.add(c)
        n++
      }
    g.position.copy(at)
    live.add(g)
    return g
  }
  // Win sparkles: gold particles bursting from the bet circle.
  const P = 160
  const sparkGeo = new THREE.BufferGeometry()
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P * 3), 3))
  const sparkVel = new Float32Array(P * 3)
  const sparkMat = new THREE.PointsMaterial({ color: 0xffd76a, size: 0.035, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })
  const sparks = new THREE.Points(sparkGeo, sparkMat)
  sparks.frustumCulled = false
  scene.add(sparks)
  let sparkT = 9
  let flash = 0
  const burst = (big: boolean) => {
    const pos = sparkGeo.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < P; i++) {
      pos.setXYZ(i, CIRCLE.x, CIRCLE.y + 0.05, CIRCLE.z)
      const a = Math.random() * Math.PI * 2
      const r = Math.random() * (big ? 1.6 : 1)
      sparkVel.set([Math.cos(a) * r, 1.5 + Math.random() * (big ? 2.5 : 1.5), Math.sin(a) * r], i * 3)
    }
    pos.needsUpdate = true
    sparkT = 0
    flash = big ? 1.6 : 1
  }

  table = {
    deal(c, to, i, up) {
      const mesh = new THREE.Mesh(cardGeo, [cardEdge, cardEdge, new THREE.MeshStandardMaterial({ map: cardFace(c), roughness: 0.6, color: 0xd8d4cc }), cardBackMat, cardEdge, cardEdge])
      mesh.position.copy(SHOE)
      mesh.rotation.set(0, 0, Math.PI) // leaves the shoe face down
      live.add(mesh)
      cards.push({ mesh, to, i })
      move(mesh, slot(to, i), { rz: up ? 0 : Math.PI })
    },
    reveal() {
      const hole = cards.find((k) => k.to === 'dealer' && k.i === 1)
      if (hole) move(hole.mesh, slot('dealer', 1).setY(FY + 0.06), { rz: 0, speed: 9 })
      setTimeout(() => hole && move(hole.mesh, slot('dealer', 1), { rz: 0 }), 250)
    },
    clear() {
      for (const k of cards) move(k.mesh, DISCARD, { rz: Math.PI, kill: true, speed: 5 })
      cards.length = 0
    },
    bet(amount) {
      if (betStack) live.remove(betStack)
      betStack = stack(amount, BANK)
      move(betStack, CIRCLE, { speed: 5 })
    },
    settle(o, pay) {
      const bet = betStack
      betStack = null
      if (!bet) return
      if (o === 'lose') return move(bet, TRAY, { kill: true, speed: 4 })
      if (o === 'push') return move(bet, BANK, { kill: true, speed: 4 })
      const win = stack(pay - pay / (o === 'blackjack' ? 2.5 : 2), TRAY)
      move(win, CIRCLE.clone().setX(0.12), { speed: 4 })
      burst(o === 'blackjack')
      setTimeout(() => {
        move(bet, BANK, { kill: true, speed: 4 })
        move(win, BANK, { kill: true, speed: 4 })
      }, 1300)
    },
  }

  // ——— Left: the old man and his mountains of chips ———
  const man = new THREE.Group()
  const skin = M.matte(0xd9a88a, 0.6)
  const tux = M.matte(0x141218, 0.55)
  const white = M.matte(0xf2efe8, 0.7)
  const limb = (a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material) => {
    const d = b.clone().sub(a)
    const me = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.9, d.length(), 16), m)
    me.position.copy(a).add(b).multiplyScalar(0.5)
    me.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())
    return me
  }
  // Chair (local: he faces +z).
  man.add(box(0.6, 0.08, 0.55, M.velvet(0x6e0b16), 0, 0.48, -0.35), box(0.6, 0.8, 0.08, M.velvet(0x6e0b16), 0, 0.9, -0.62), box(0.64, 0.05, 0.1, gold, 0, 1.32, -0.62))
  for (const [x, z] of [[-0.26, -0.1], [0.26, -0.1], [-0.26, -0.58], [0.26, -0.58]]) man.add(cyl(0.025, 0.02, 0.45, gold, x!, 0.22, z!, 8))
  const torso = new THREE.Group()
  torso.position.set(0, 0.55, -0.32)
  torso.add(cyl(0.2, 0.25, 0.6, tux, 0, 0.3, 0, 24), box(0.14, 0.4, 0.02, white, 0, 0.36, 0.2))
  torso.add(new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.07, 4).rotateZ(Math.PI / 2), M.matte(0xa51c1c)).translateX(0.035).translateY(0.54).translateZ(0.21))
  torso.add(new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.07, 4).rotateZ(-Math.PI / 2), M.matte(0xa51c1c)).translateX(-0.035).translateY(0.54).translateZ(0.21))
  torso.add(new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.008, 6, 32, Math.PI), gold).translateY(0.45).translateZ(0.15).rotateX(-0.3).rotateZ(Math.PI))
  torso.rotation.x = 0.12
  man.add(torso)
  for (const s of [-1, 1]) man.add(limb(new THREE.Vector3(s * 0.1, 0.52, -0.3), new THREE.Vector3(s * 0.12, 0.5, 0.15), 0.08, tux), limb(new THREE.Vector3(s * 0.12, 0.5, 0.15), new THREE.Vector3(s * 0.12, 0.05, 0.2), 0.06, tux))
  const head = new THREE.Group()
  head.position.set(0, 1.27, -0.22)
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.13, 32, 24), skin), new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 8), skin).translateZ(0.13).translateY(-0.01))
  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.34, 24).rotateX(Math.PI), white)
  beard.position.set(0, -0.17, 0.07)
  beard.rotation.x = 0.25
  head.add(beard, new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 12).scale(1.15, 0.6, 0.8), white).translateY(-0.05).translateZ(0.06))
  for (const s of [-1, 1]) {
    head.add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.012, 20).rotateX(Math.PI / 2), M.matte(0x050505, 0.15)).translateX(s * 0.048).translateY(0.03).translateZ(0.122))
    head.add(box(0.06, 0.018, 0.03, white, s * 0.05, 0.075, 0.115))
    head.add(new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), white).translateX(s * 0.115).translateY(0.0).translateZ(-0.02))
  }
  head.add(box(0.03, 0.006, 0.006, gold, 0, 0.03, 0.128))
  // A gold-banded fedora: the hat of legends.
  head.add(cyl(0.21, 0.21, 0.012, tux, 0, 0.1, 0, 32), cyl(0.12, 0.13, 0.13, tux, 0, 0.17, 0, 32), cyl(0.132, 0.132, 0.03, gold, 0, 0.125, 0, 32))
  head.rotation.x = 0.15
  man.add(head)
  const arms: THREE.Group[] = []
  for (const s of [-1, 1]) {
    const arm = new THREE.Group()
    arm.position.set(s * 0.25, 1.05, -0.3)
    arm.add(limb(new THREE.Vector3(0, 0, 0), new THREE.Vector3(s * 0.05, -0.3, 0.12), 0.055, tux), limb(new THREE.Vector3(s * 0.05, -0.3, 0.12), new THREE.Vector3(-s * 0.08, -0.25, 0.48), 0.045, tux))
    arm.add(new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), skin).translateX(-s * 0.09).translateY(-0.24).translateZ(0.53))
    man.add(arm)
    arms.push(arm)
  }
  // The chip he rolls across his knuckles.
  const rollChip = new THREE.Mesh(chipGeo.clone().rotateX(Math.PI / 2).scale(0.8, 0.8, 0.8), chipMats(500))
  arms[1]!.add(rollChip)
  // His table, buried under chips: one instanced mesh, many colours.
  man.add(cyl(0.75, 0.75, 0.06, M.velvet(0x12603a), 0, 0.76, 0.5, 48), cyl(0.78, 0.78, 0.04, gold, 0, 0.72, 0.5, 48), cyl(0.12, 0.3, 0.72, darkWood, 0, 0.36, 0.5, 24))
  const chipColors = [0x1c4fa5, 0xa51c1c, 0x1a1a1a, 0x5b2a86, 0x167a3a, 0xd4af37, 0xf2efe8]
  const pile = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.04, 0.04, 0.011, 20), new THREE.MeshStandardMaterial({ roughness: 0.4 }), 900)
  const mtx = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const e = new THREE.Euler()
  let ci = 0
  const put = (x: number, y: number, z: number, tilt = 0) => {
    if (ci >= 900) return
    q.setFromEuler(e.set((Math.random() - 0.5) * tilt, Math.random() * 6, (Math.random() - 0.5) * tilt))
    pile.setMatrixAt(ci, mtx.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1)))
    pile.setColorAt(ci++, new THREE.Color(chipColors[Math.floor(Math.random() * chipColors.length)]!))
  }
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + 0.3
    const r = 0.35 + (i % 3) * 0.12
    const x = Math.cos(a) * r
    const z = 0.5 + Math.sin(a) * r * 0.9
    if (z < 0.25 && Math.abs(x) < 0.25) continue // keep his hands free
    for (let k = 0; k < 6 + ((i * 5) % 18); k++) put(x, 0.8 + k * 0.0115, z)
  }
  // Mountains on the floor around him, heaped like cones.
  for (const [mx, mz, mr, mh] of [[-0.85, 0.3, 0.45, 0.6], [0.9, 0.0, 0.4, 0.5], [0.7, 1.1, 0.35, 0.35], [-0.7, 1.0, 0.3, 0.3]] as const)
    for (let k = 0; k < 150; k++) {
      const r = Math.sqrt(Math.random()) * mr
      const a = Math.random() * Math.PI * 2
      const top = mh * (1 - r / mr)
      put(mx + Math.cos(a) * r, 0.006 + Math.random() * top, mz + Math.sin(a) * r, 1.2)
    }
  pile.count = ci
  man.add(pile)
  man.position.set(-4.0, 0, 0)
  man.scale.setScalar(1.15)
  man.rotation.y = Math.PI / 2
  man.userData.pick = 'legend'
  scene.add(man)
  const manSpot = new THREE.SpotLight(0xffd8a0, 90, 10, 0.5, 0.5)
  manSpot.position.set(-1.8, 4.6, 0.8)
  manSpot.target.position.set(-3.6, 0.8, 0)
  manSpot.castShadow = true
  manSpot.shadow.mapSize.set(1024, 1024)
  scene.add(manSpot, manSpot.target)
  // Gold plaque on a brass post, turned towards the visitor.
  const post = new THREE.Group()
  post.add(cyl(0.03, 0.03, 1.0, gold, 0, 0.5, 0, 12), cyl(0.18, 0.2, 0.04, gold, 0, 0.02, 0, 32))
  const plate = sign('La Légende\ndu Vieil Homme', 0.62, 0.34, { bg: '#c9a24a', fg: '#2a1a08', border: '#6a4a12' })
  plate.position.set(0, 1.08, 0)
  plate.rotation.x = -0.6
  post.add(plate)
  post.position.set(-2.5, 0, 1.0)
  post.rotation.y = Math.atan2(-post.position.x, -post.position.z)
  post.userData.pick = 'legend'
  scene.add(post)
  const wallTitle = (text: string, k: number) => {
    const t = sign(text, 5, 0.5, { fg: '#e8c76a', metal: true, glow: 0.3 })
    const a = [0, Math.PI / 2, Math.PI, -Math.PI / 2][k]!
    t.position.set(-Math.sin(a) * (S / 2 - 0.1), 4.2, -Math.cos(a) * (S / 2 - 0.1))
    t.rotation.y = a
    scene.add(t)
  }
  wallTitle('LA LÉGENDE DU VIEIL HOMME', 1)

  // ——— Right: the showcase of lucky artefacts ———
  const vit = new THREE.Group()
  const black = M.marble(0x1a1416, 0xc9a24a, 5)
  vit.add(box(2.6, 0.95, 1.0, black, 0, 0.475, 0), box(2.66, 0.06, 1.06, gold, 0, 0.95, 0), box(2.66, 0.08, 1.06, gold, 0, 0.04, 0))
  const thinGlass = new THREE.MeshStandardMaterial({ color: 0xe8f0ff, roughness: 0.05, transparent: true, opacity: 0.08, envMapIntensity: 0.4, depthWrite: false })
  const glass = box(2.5, 1.3, 0.92, thinGlass, 0, 1.6, 0)
  glass.userData.noCast = true
  vit.add(glass, box(2.66, 0.1, 1.06, gold, 0, 2.3, 0))
  for (const x of [-1.27, 1.27]) for (const z of [-0.48, 0.48]) vit.add(box(0.04, 1.3, 0.04, gold, x, 1.6, z))
  vit.add(box(2.6, 0.03, 0.03, neonRed, 0, 0.9, 0.53), box(2.6, 0.03, 0.03, neonRed, 0, 2.36, 0.53))
  const vitPlaque = sign('La Black Lotus · Le Dé Holographique\n(cliquez pour lire la plaque)', 1.4, 0.3, { bg: '#c9a24a', fg: '#2a1a08', border: '#6a4a12' })
  vitPlaque.position.set(0, 0.55, 0.505)
  vitPlaque.userData.pick = 'artefacts'
  vit.add(vitPlaque)
  for (const x of [-0.6, 0.6]) vit.add(cyl(0.2, 0.24, 0.3, black, x, 1.1, 0, 32), cyl(0.21, 0.21, 0.02, gold, x, 1.26, 0, 32))
  // The Black Lotus under its own glass case, levitating.
  const lotus = new THREE.Group()
  const cardMesh = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.364, 0.004), [
    cardEdge, cardEdge, cardEdge, cardEdge,
    new THREE.MeshStandardMaterial({ map: lotusFace(), roughness: 0.35, emissive: 0xffffff, emissiveMap: lotusFace(), emissiveIntensity: 0.3 }),
    new THREE.MeshStandardMaterial({ map: magicBack(), roughness: 0.5 }),
  ])
  const foil = foilMaterial()
  const foilPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.364), foil)
  foilPlane.position.z = 0.003
  foilPlane.userData.noCast = true
  const caseMesh = box(0.3, 0.41, 0.03, thinGlass, 0, 0, 0)
  caseMesh.userData.noCast = true
  lotus.add(cardMesh, foilPlane, caseMesh, box(0.31, 0.012, 0.035, gold, 0, -0.21, 0), box(0.31, 0.012, 0.035, gold, 0, 0.21, 0))
  lotus.position.set(-0.6, 1.62, 0)
  lotus.scale.setScalar(1.9)
  lotus.userData.pick = 'artefacts'
  vit.add(lotus)
  // The holographic d20.
  const dieGroup = new THREE.Group()
  const dieGeo = new THREE.IcosahedronGeometry(0.15, 0)
  const dieMat = new THREE.MeshPhysicalMaterial({ color: 0x9ad8ff, roughness: 0.05, transmission: 0.85, thickness: 0.3, ior: 1.6, iridescence: 1, iridescenceIOR: 1.8, emissive: 0x2a50ff, emissiveIntensity: 0.35, transparent: true })
  const dieMesh = new THREE.Mesh(dieGeo, dieMat)
  dieMesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(dieGeo), new THREE.LineBasicMaterial({ color: new THREE.Color(0x9ff4ff).multiplyScalar(2.2) })))
  dieMesh.add(new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), M.light(0x66d0ff, 2.4)))
  dieGroup.add(dieMesh)
  const flecks = new THREE.Points(
    new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(Array.from({ length: 60 * 3 }, (_, i) => (i % 3 === 1 ? (Math.random() - 0.5) * 0.5 : (Math.random() - 0.5) * 0.7))), 3)),
    new THREE.PointsMaterial({ color: 0xa8e8ff, size: 0.02, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }),
  )
  flecks.raycast = dieMesh.children[0]!.raycast = () => {} // points and lines pick within 1 m by default: only the die itself is clickable
  dieGroup.add(flecks)
  const dieHit = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 0.4), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }))
  dieHit.userData.noCast = true
  dieGroup.add(dieHit)
  dieGroup.position.set(0.6, 1.62, 0)
  dieGroup.scale.setScalar(1.4)
  dieGroup.userData.pick = 'vitrine'
  vit.add(dieGroup)
  const dieLight = new THREE.PointLight(0x66d0ff, 2.5, 2.5, 2)
  dieLight.position.set(0.6, 1.62, 0.3)
  vit.add(dieLight)
  // Golden beams from the ceiling onto each relic.
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xffc860, transparent: true, opacity: 0.045, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
  for (const x of [-0.6, 0.6]) {
    const beam = new THREE.Mesh(new THREE.ConeGeometry(0.32, H - 1.3, 32, 1, true), beamMat)
    beam.position.set(x, 1.3 + (H - 1.3) / 2, 0)
    beam.userData.noCast = true
    vit.add(beam)
    const s = new THREE.SpotLight(0xffcc66, 45, 6, 0.12, 0.4)
    s.position.set(x, H - 0.1, 0)
    s.target.position.set(x, 1.3, 0)
    vit.add(s, s.target)
  }
  vit.position.set(4.1, 0, 0)
  vit.rotation.y = -Math.PI / 2
  scene.add(vit)
  const vitFill = new THREE.SpotLight(0xffe0b0, 40, 9, 0.45, 0.6)
  vitFill.position.set(1.6, 4.5, 0)
  vitFill.target.position.set(4.1, 1.2, 0)
  scene.add(vitFill, vitFill.target)
  wallTitle('LES ARTEFACTS DE LA CHANCE', 3)

  // ——— Behind: the Las Vegas exit door ———
  const door = new THREE.Group()
  const lacquer = new THREE.MeshPhysicalMaterial({ color: 0x6a0a14, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.06 })
  // The opening glows warm like the hall beyond, seen once the doors swing open.
  door.add(box(3.6, 4.3, 0.3, gold, 0, 2.15, -0.1), box(3.0, 3.6, 0.1, M.light(0xffe0b0, LIGHTING.backlight), 0, 1.8, 0.02))
  // Two leaves filling the 3.0 x 3.6 opening exactly, each hung on a hinge at the frame's outer edge.
  const leaves = [-1, 1].map((s) => {
    const leaf = new THREE.Group()
    leaf.position.set(s * 1.5, 0, 0.08)
    leaf.add(box(1.5, 3.6, 0.1, lacquer, -s * 0.75, 1.8, 0))
    const inlay = box(1.0, 1.0, 0.02, gold, -s * 0.75, 2.3, 0.06)
    inlay.rotation.z = Math.PI / 4
    inlay.scale.set(0.7, 0.7, 1)
    leaf.add(inlay, box(0.9, 0.9, 0.025, lacquer, -s * 0.75, 2.3, 0.065).rotateZ(Math.PI / 4).translateZ(0.002))
    leaf.add(cyl(0.025, 0.025, 1.2, gold, -s * 1.38, 1.5, 0.12, 16))
    door.add(leaf)
    return { leaf, s }
  })
  // Marquee bulbs chasing around the frame.
  const bulbA = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffd27a, emissiveIntensity: 2 })
  const bulbB = bulbA.clone()
  const bulbGeo = new THREE.SphereGeometry(0.04, 12, 8)
  let bi = 0
  const bulb = (x: number, y: number) => door.add(new THREE.Mesh(bulbGeo, bi++ % 2 ? bulbA : bulbB).translateX(x).translateY(y).translateZ(0.08))
  for (let x = -1.6; x <= 1.61; x += 0.2) bulb(x, 4.15)
  for (let y = 0.25; y < 4.1; y += 0.2) {
    bulb(-1.65, y)
    bulb(1.65, y)
  }
  const exitSign = sign('SORTIE', 1.8, 0.5, { fg: '#ff3b4e', glow: LIGHTING.textGlow, font: `700 SIZEpx 'Didot', Georgia, serif` })
  exitSign.position.set(0, 4.62, 0.05)
  door.add(exitSign, box(2.2, 0.03, 0.03, neonRed, 0, 4.92, 0.05), box(2.2, 0.03, 0.03, neonRed, 0, 4.33, 0.05))
  for (const s of [-1, 1]) {
    door.add(box(0.03, 0.62, 0.03, neonRed, s * 1.1, 4.62, 0.05))
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), neonGold)
    star.scale.z = 0.2
    star.position.set(s * 2.2, 3.6, 0.1)
    door.add(star)
  }
  door.scale.setScalar(0.82)
  door.position.z = S / 2 - 0.05
  door.rotation.y = Math.PI
  door.userData.pick = 'exit'
  scene.add(door)
  const doorSpot = new THREE.SpotLight(0xffe0b0, 50, 10, 0.5, 0.6)
  doorSpot.position.set(0, H - 0.2, S / 2 - 3)
  doorSpot.target.position.set(0, 1.8, S / 2)
  scene.add(doorSpot, doorSpot.target)

  // ——— Navigation and picking ———

  let throwT = -1
  let throwN = 0
  const throwDie = () => {
    if (throwT >= 0) return
    throwT = 0
    throwN = 1 + Math.floor(Math.random() * 20)
    dieResult.value = null
    audio.chips(0.5)
  }

  const pickables = [bj, man, post, lotus, vitPlaque, dieGroup, door]
  canvas.addEventListener('pointermove', (e) => {
    mouse.x = e.clientX
    mouse.y = e.clientY
    const p = playing.value || plaque.value ? null : pickAt<Pick>(e, camera, pickables)
    hovered.value = typeof p === 'string' ? tips[p]! : null
    canvas.style.cursor = p ? 'pointer' : 'default'
  })
  canvas.addEventListener('click', (e) => {
    audio.start()
    if (playing.value || plaque.value) return
    const p = pickAt<Pick>(e, camera, pickables)
    if (p === 'table') {
      if (view.value === TABLE) sit()
    }
    else if (p === 'legend') plaque.value = legend
    else if (p === 'artefacts') plaque.value = artefacts
    else if (p === 'vitrine') throwDie()
    else if (p === 'exit') leave()
  })

  const pitchDown = Math.atan2(ZOOM.y - FY, ZOOM.z - (TZ + 0.75))
  return (t, dt) => {
    const k = Math.min(1, dt * 2.5)
    camera.position.lerp(playing.value ? ZOOM : CENTER, k)
    camera.rotation.y += (targetYaw - camera.rotation.y) * Math.min(1, dt * 5)
    camera.rotation.x += ((playing.value ? -pitchDown : -0.07) - camera.rotation.x) * k

    for (const m of movers) {
      const s = Math.min(1, dt * m.speed)
      m.o.position.lerp(m.to, s)
      m.o.rotation.z += (m.rz - m.o.rotation.z) * Math.min(1, dt * 9)
      if (m.o.position.distanceToSquared(m.to) < 1e-6 && Math.abs(m.rz - m.o.rotation.z) < 0.01) {
        movers.delete(m)
        if (m.kill) live.remove(m.o)
      }
    }
    if (sparkT < 2) {
      sparkT += dt
      const pos = sparkGeo.attributes.position as THREE.BufferAttribute
      for (let i = 0; i < P; i++) {
        sparkVel[i * 3 + 1]! -= 4 * dt
        pos.setXYZ(i, pos.getX(i) + sparkVel[i * 3]! * dt, Math.max(FY, pos.getY(i) + sparkVel[i * 3 + 1]! * dt), pos.getZ(i) + sparkVel[i * 3 + 2]! * dt)
      }
      pos.needsUpdate = true
      sparkMat.opacity = Math.max(0, 1 - sparkT / 2)
    }
    flash = Math.max(0, flash - dt * 0.8)
    winLight.intensity = flash * 12
    ;(tableSign.material as THREE.MeshStandardMaterial).emissiveIntensity = LIGHTING.textGlow * (0.8 + 0.2 * Math.sin(t * 3) + flash * 0.3)

    // Old man: breathing, slow nods, a chip rolling over his knuckles, the other hand tapping a stack.
    torso.scale.set(1 + Math.sin(t * 1.4) * 0.015, 1 + Math.sin(t * 1.4) * 0.02, 1)
    head.rotation.x = 0.15 + Math.sin(t * 0.9) * 0.06 + Math.max(0, Math.sin(t * 0.35)) ** 8 * 0.25
    head.rotation.y = Math.sin(t * 0.4) * 0.12
    const roll = Math.sin(t * 2.2)
    rollChip.position.set(-0.09 + roll * 0.045, -0.19 + Math.abs(Math.cos(t * 2.2)) * 0.02, 0.53)
    rollChip.rotation.z = -roll * 4
    arms[0]!.rotation.x = Math.max(0, Math.sin(t * 3.1)) * 0.06

    // Showcase: card hovering and swaying, foil shimmering, the die turning (or tumbling when thrown).
    lotus.position.y = 1.72 + Math.sin(t * 1.3) * 0.03
    lotus.rotation.y = Math.sin(t * 0.5) * 0.45
    foil.uniforms.time!.value = t
    flecks.rotation.y = t * 0.6
    dieLight.color.setHSL((t * 0.08) % 1, 0.8, 0.6)
    dieMat.emissive.setHSL((t * 0.08 + 0.5) % 1, 0.9, 0.3)
    if (throwT >= 0) {
      throwT += dt
      const d = Math.min(throwT / 2.2, 1)
      dieMesh.position.y = Math.abs(Math.sin(throwT * 5)) * 0.4 * (1 - d) ** 2
      dieMesh.rotation.x += dt * 18 * (1 - d)
      dieMesh.rotation.z += dt * 13 * (1 - d)
      if (d >= 1) {
        throwT = -1
        dieResult.value = { n: throwN, text: prophecy(throwN) }
        if (throwN === 20) audio.win(true)
        setTimeout(() => dieResult.value?.n === throwN && (dieResult.value = null), 6000)
      }
    } else {
      dieMesh.position.y = Math.sin(t * 1.1) * 0.03
      dieMesh.rotation.x += dt * 0.3
      dieMesh.rotation.y += dt * 0.45
    }

    // Door marquee: two alternating sets of bulbs.
    const on = Math.floor(t * 4) % 2
    bulbA.emissiveIntensity = on ? 2.4 : 0.4
    bulbB.emissiveIntensity = on ? 0.4 : 2.4
    if (doorT >= 0 && doorT < 1) {
      doorT = Math.min(1, doorT + dt / 1.4)
      // Both leaves swing into the room (the frame and wall are behind them), wide open at ~95°.
      const a = THREE.MathUtils.smootherstep(doorT, 0, 1) * 1.65
      for (const { leaf, s } of leaves) leaf.rotation.y = s * a
      if (doorT === 1) emit('exit')
    }
    wheel.update?.(t, false)
  }
})
</script>

<template>
  <div class="room">
    <div ref="host" class="canvas" />

    <p v-if="playing" class="hud top">Jetons virtuels, aucune mise réelle</p>
    <NavChevrons v-else :prev="`Vers ${VIEWS[(view + 3) % 4]}`" :next="`Vers ${VIEWS[(view + 1) % 4]}`" @turn="turn" />
    <button class="mute" :aria-label="muted ? 'Activer le son' : 'Couper le son'" :aria-pressed="muted" @click="muted = !muted">
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
        <path v-if="!muted" d="M16 8.5a5 5 0 010 7M18.5 6a8.5 8.5 0 010 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
        <path v-else d="M16 9l6 6M22 9l-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
      </svg>
    </button>

    <!-- Table and door are clickable in 3D; these buttons only show on keyboard focus. -->
    <footer v-if="!playing" class="hud bottom">
      <button v-if="view === TABLE" class="cta sr-focus" @click="sit">S'asseoir à la table</button>
      <button v-else-if="view === DOOR" class="cta sr-focus" @click="leave">Retour au hall</button>
    </footer>

    <div v-if="hovered && !playing && !plaque" class="tooltip" :style="{ left: mouse.x + 16 + 'px', top: mouse.y + 16 + 'px' }">{{ hovered }}</div>

    <Transition name="fade">
      <div v-if="dieResult" class="toast" role="status">
        <strong>{{ dieResult.n }}</strong>
        <span>{{ dieResult.text }}</span>
      </div>
    </Transition>

    <!-- Blackjack: controls at the bottom, AI coach on the right. -->
    <template v-if="playing">
      <Transition name="fade">
        <div v-if="game.outcome" :key="game.message" class="banner" :class="game.outcome" role="status">
          {{ { blackjack: 'BLACKJACK !', win: 'GAGNÉ !', push: 'ÉGALITÉ', lose: 'PERDU' }[game.outcome] }}
        </div>
      </Transition>
      <section class="bj" aria-label="Table de blackjack">
        <div class="scores">
          <span>Croupier <b>{{ game.dealer.length ? dScore.total : '–' }}</b></span>
          <span>Vous <b>{{ game.player.length ? pScore.total : '–' }}</b><small v-if="pScore.soft && game.player.length"> (souple)</small></span>
          <span>Jetons <b>{{ game.bank }}</b></span>
          <span>Mise <b>{{ game.stake || game.bet }}</b></span>
        </div>
        <p class="msg" aria-live="polite">{{ game.message }}</p>
        <div v-if="canBet" class="row">
          <template v-if="game.bank >= 10">
            <button v-for="c in CHIPS" :key="c" class="chip" :class="'c' + c" :disabled="game.bet + c > game.bank" @click="addBet(c)">+{{ c }}</button>
            <button class="ghost" @click="clearBet">Effacer</button>
            <button class="cta" :disabled="game.bet > game.bank" @click="deal">Distribuer</button>
          </template>
          <button v-else class="cta" @click="reload">Recharger 1000 jetons gratuits</button>
        </div>
        <div v-else class="row">
          <button class="act" :class="{ best: coach?.action === 'hit' }" :disabled="game.phase !== 'player'" @click="hit">Tirer <kbd>T</kbd></button>
          <button class="act" :class="{ best: coach?.action === 'stand' }" :disabled="game.phase !== 'player'" @click="stand">Rester <kbd>R</kbd></button>
          <button class="act" :class="{ best: coach?.action === 'double' }" :disabled="!canDouble" @click="double">Doubler <kbd>D</kbd></button>
        </div>
        <button class="leave" @click="playing = false">Quitter la table</button>
      </section>

      <aside class="coach" aria-label="Coach IA">
        <h2><span class="dot" />Coach IA</h2>
        <template v-if="coach">
          <div class="advice">
            <p class="kicker">Action recommandée</p>
            <p class="action">{{ BJ.actionName[coach.action] }}</p>
            <p>{{ coach.why }}</p>
          </div>
          <h3>Espérance par action <small>(gain moyen, % de la mise)</small></h3>
          <ul class="evs">
            <li :class="{ best: coach.action === 'stand' }"><span>Rester</span><b>{{ signed(coach.ev.stand) }}</b></li>
            <li :class="{ best: coach.action === 'hit' }"><span>Tirer</span><b>{{ signed(coach.ev.hit) }}</b></li>
            <li v-if="coach.ev.double !== null" :class="{ best: coach.action === 'double', off: !canDouble }"><span>Doubler</span><b>{{ signed(coach.ev.double) }}</b></li>
          </ul>
          <h3>Risque de dépasser 21 en tirant</h3>
          <div class="meter"><i :style="{ width: coach.bust * 100 + '%' }" /><b>{{ pc(coach.bust) }}</b></div>
        </template>
        <p v-else class="muted">
          {{ game.phase === 'player' || game.phase === 'deal' || game.phase === 'dealer' ? 'Le croupier joue…' : 'Distribuez une main : le coach calculera en direct vos probabilités et la meilleure action.' }}
        </p>
        <template v-if="odds">
          <h3>Main finale du croupier <small>(carte visible : {{ upValue === 1 ? 'As' : upValue }})</small></h3>
          <ul class="dist">
            <li v-for="(p, i) in odds" :key="i" :class="{ bust: i === 5 }">
              <span>{{ i === 5 ? 'Saute' : 17 + i }}</span><i :style="{ width: p * 100 + '%' }" /><b>{{ pc(p) }}</b>
            </li>
          </ul>
        </template>
        <h3>Comptage de cartes Hi-Lo</h3>
        <div class="count">
          <div><small>Compte courant</small><b>{{ game.running > 0 ? '+' : '' }}{{ game.running }}</b></div>
          <div><small>Jeux restants</small><b>{{ count.decks.toFixed(1) }}</b></div>
          <div><small>Compte réel</small><b>{{ count.trueCount >= 0 ? '+' : '' }}{{ count.trueCount.toFixed(1) }}</b></div>
          <div><small>Avantage</small><b :class="count.edge > 0 ? 'pos' : 'neg'">{{ count.edge > 0 ? '+' : '' }}{{ count.edge.toFixed(1) }} %</b></div>
        </div>
        <p class="tip">{{ count.tip }}</p>
        <details>
          <summary>Comment fonctionne le Hi-Lo ?</summary>
          <p>Chaque carte vue modifie le compte courant : <b>+1</b> pour 2 à 6, <b>0</b> pour 7 à 9, <b>−1</b> pour les 10, figures et As. Divisé par le nombre de jeux restant dans le sabot, il donne le compte réel.</p>
          <p>Un compte réel positif signifie que les grosses cartes abondent : plus de blackjacks payés 3 pour 2, plus de croupiers qui sautent. Chaque point vaut environ +0,5 % d'avantage. Les casinos réels repèrent les compteurs et mélangent plus tôt.</p>
        </details>
      </aside>
    </template>

    <Transition name="card">
      <div v-if="plaque" class="backdrop" @click.self="plaque = null">
        <article class="card" role="dialog" aria-modal="true" :aria-label="plaque.name">
          <button ref="closeBtn" class="close" aria-label="Fermer" @click="plaque = null">×</button>
          <header>
            <p class="ref">{{ plaque.ref }}</p>
            <h2>{{ plaque.name }}</h2>
            <p class="teaser">{{ plaque.teaser }}</p>
          </header>
          <div class="body">
            <section v-for="s in plaque.sections" :key="s.title">
              <h3>{{ s.title }}</h3>
              <p v-for="p in s.paragraphs" :key="p">{{ p }}</p>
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
.top { margin: 0; font-size: 0.85rem; opacity: 0.75; }
.sr-focus:not(:focus) { width: 1px; height: 1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.bottom { bottom: 18px; display: flex; flex-direction: column; align-items: center; gap: 10px; }
.hint { margin: 0; text-shadow: 0 1px 4px #000; }
button { font: inherit; cursor: pointer; border: none; color: #fff; border-radius: 999px; padding: 9px 16px; background: #000a; backdrop-filter: blur(6px); }
button:focus-visible { outline: 2px solid var(--gold); outline-offset: 2px; }
button:disabled { opacity: 0.4; cursor: default; }
.cta { background: linear-gradient(#e6c35c, #b8901f); color: #1a1005; font-weight: 700; padding: 11px 22px; box-shadow: 0 0 18px #d4af3766; }
.ghost { border: 1px solid #fff5; }
.mute { position: absolute; z-index: 4; top: 14px; right: 14px; width: 44px; height: 44px; padding: 0; display: grid; place-items: center; border: 1px solid var(--gold); color: var(--gold); }
.tooltip { position: fixed; z-index: 2; pointer-events: none; max-width: 280px; padding: 8px 12px; border-radius: 8px; background: #000c; border: 1px solid #d4af3755; font-size: 0.9rem; }
.toast { position: absolute; z-index: 2; top: 80px; left: 50%; transform: translateX(-50%); display: flex; align-items: center; gap: 14px; width: min(520px, 90vw); box-sizing: border-box; padding: 12px 18px; border-radius: 12px; background: #0a1020e6; border: 1px solid #6fd8ff; box-shadow: 0 0 24px #4fc8ff55; }
.toast strong { font-size: 2rem; color: #9ff4ff; text-shadow: 0 0 12px #4fc8ff; }

.bj { position: absolute; z-index: 2; left: 16px; bottom: 16px; width: min(560px, calc(100vw - 32px)); box-sizing: border-box; padding: 14px 16px; border-radius: 14px; background: #0b0607e0; border: 1px solid #d4af3766; backdrop-filter: blur(8px); }
.scores { display: flex; flex-wrap: wrap; gap: 6px 18px; font-size: 0.95rem; }
.scores b { color: #f4dc8f; font-size: 1.15rem; margin-left: 4px; }
.msg { min-height: 1.4em; margin: 8px 0; opacity: 0.9; }
.row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.chip { width: 54px; height: 54px; padding: 0; border-radius: 50%; font-weight: 700; border: 4px dashed #f4ead2; }
.c10 { background: #1c4fa5; } .c50 { background: #a51c1c; } .c100 { background: #1a1a1a; } .c500 { background: #5b2a86; }
.act { flex: 1; min-width: 100px; border: 1px solid #fff4; }
.act.best:not(:disabled) { border-color: var(--gold); box-shadow: 0 0 14px #d4af3788; }
kbd { font-size: 0.7rem; opacity: 0.6; margin-left: 4px; }
.leave { position: absolute; top: 10px; right: 10px; padding: 4px 12px; font-size: 0.8rem; border: 1px solid #fff3; }
.banner { position: absolute; z-index: 2; top: 22%; left: 50%; transform: translateX(-50%); font: 700 clamp(2rem, 6vw, 4rem) Georgia, serif; letter-spacing: 0.08em; pointer-events: none; text-shadow: 0 0 20px currentColor; }
.banner.blackjack, .banner.win { color: #ffd76a; }
.banner.blackjack { animation: pulse 0.6s ease-in-out 3; }
.banner.lose { color: #ff6b6b; }
.banner.push { color: #ddd; }
@keyframes pulse { 50% { transform: translateX(-50%) scale(1.12); } }

.coach { position: absolute; z-index: 2; right: 16px; top: 70px; bottom: 16px; width: min(340px, calc(100vw - 32px)); box-sizing: border-box; overflow-y: auto; overscroll-behavior: contain; padding: 14px 16px; border-radius: 14px; background: #06100be6; border: 1px solid #3fd18a66; backdrop-filter: blur(8px); font-size: 0.9rem; line-height: 1.45; }
.coach h2 { margin: 0 0 10px; font-size: 1.1rem; display: flex; align-items: center; gap: 8px; color: #8ff0c0; }
.dot { width: 9px; height: 9px; border-radius: 50%; background: #3fd18a; box-shadow: 0 0 8px #3fd18a; animation: blink 1.6s infinite; }
@keyframes blink { 50% { opacity: 0.3; } }
.coach h3 { margin: 14px 0 6px; font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.06em; color: #f4dc8f; }
.coach h3 small { text-transform: none; letter-spacing: 0; opacity: 0.7; }
.advice { padding: 10px 12px; border-radius: 10px; background: #3fd18a1a; border: 1px solid #3fd18a55; }
.advice p { margin: 0; }
.kicker { font-size: 0.75rem; opacity: 0.7; }
.action { font-size: 1.4rem; font-weight: 700; color: #8ff0c0; margin: 2px 0 6px !important; }
.muted { opacity: 0.75; }
ul { list-style: none; margin: 0; padding: 0; }
.evs li { display: flex; justify-content: space-between; padding: 4px 8px; border-radius: 6px; }
.evs li.best { background: #3fd18a26; color: #8ff0c0; }
.evs li.off { opacity: 0.5; }
.meter, .dist li { position: relative; display: flex; align-items: center; gap: 8px; }
.meter { height: 20px; border-radius: 10px; background: #ffffff14; overflow: hidden; }
.meter i { position: absolute; inset: 0 auto 0 0; background: linear-gradient(90deg, #f0c040, #e04040); }
.meter b { position: relative; margin-left: 8px; }
.dist li { margin: 3px 0; }
.dist span { width: 44px; }
.dist i { height: 10px; border-radius: 5px; background: #d4af37; max-width: 160px; }
.dist li.bust i { background: #e04040; }
.dist b { margin-left: auto; font-weight: 500; }
.count { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.count div { padding: 6px 8px; border-radius: 8px; background: #ffffff0d; display: flex; flex-direction: column; }
.count small { opacity: 0.7; font-size: 0.72rem; }
.count b { font-size: 1.15rem; }
.pos { color: #8ff0c0; } .neg { color: #ff8a8a; }
.tip { margin: 8px 0; }
details { margin-top: 6px; opacity: 0.9; }
summary { cursor: pointer; color: #f4dc8f; }
details p { margin: 6px 0; }
@media (max-width: 900px) { .coach { top: auto; bottom: auto; top: 64px; max-height: 38vh; } }

.backdrop { position: fixed; inset: 0; z-index: 5; display: grid; place-items: center; padding: 16px; background: #0008; backdrop-filter: blur(3px); }
.card { position: relative; width: min(720px, 100%); max-height: min(80vh, 760px); display: flex; flex-direction: column; box-sizing: border-box; padding: 26px 28px 18px; border-radius: 6px; border: 2px solid var(--gold); outline: 1px solid #d4af3766; outline-offset: -8px;
  background: radial-gradient(ellipse at 20% 0%, #3a1218 0%, transparent 60%), linear-gradient(135deg, #1a0a0d, #0e0708 60%, #10180f); box-shadow: 0 20px 60px #000c; font-family: Georgia, 'Times New Roman', serif; line-height: 1.6; }
.card header { text-align: center; border-bottom: 1px solid #d4af3766; padding-bottom: 12px; margin: 0 24px 6px; }
.ref { margin: 0; font-size: 0.72rem; letter-spacing: 0.12em; text-transform: uppercase; color: #d4af37cc; }
.card h2 { margin: 6px 0 2px; font-size: 1.6rem; color: var(--gold); letter-spacing: 0.04em; }
.teaser { margin: 0; font-style: italic; opacity: 0.8; }
.body { overflow-y: auto; overscroll-behavior: contain; padding: 4px 10px 4px 0; }
.body h3 { margin: 18px 0 6px; font-size: 1.05rem; color: var(--gold); text-transform: uppercase; letter-spacing: 0.1em; }
.body p { margin: 0 0 10px; text-align: justify; }
.close { position: absolute; top: 10px; right: 12px; width: 36px; height: 36px; padding: 0; border-radius: 50%; font-size: 1.4rem; line-height: 1; background: transparent; color: var(--gold); border: 1px solid #d4af3788; }
.fade-enter-active, .fade-leave-active, .card-enter-active, .card-leave-active { transition: opacity 0.25s ease; }
.fade-enter-from, .fade-leave-to, .card-enter-from, .card-leave-to { opacity: 0; }
@media (prefers-reduced-motion: reduce) { .banner.blackjack, .dot { animation: none; } }
</style>
