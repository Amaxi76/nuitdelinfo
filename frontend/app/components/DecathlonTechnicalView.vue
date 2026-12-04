<script setup lang="ts">
import type { DecathlonProduct } from '~~/shared/types/decathlon'
import type { CartAddPayload } from './DecathlonEverydayView.vue'

const props = defineProps<{
  product: DecathlonProduct
}>()

const emit = defineEmits<{
  back: []
  addToCart: [item: CartAddPayload]
}>()

const activeImageIndex = ref(0)
const selectedSize = ref<string>(props.product.sizes.find((s) => s.size === 'M' && s.inStock)?.size ?? props.product.sizes[0]?.size ?? 'M')
const purchaseMode = ref<'new' | 'secondlife'>('new')
const riderHeight = ref(177)
const ridingStyle = ref<'comfort' | 'sport'>('comfort')
const activeHotspot = ref<'frame' | 'fork' | 'cockpit' | 'drivetrain' | 'brakes' | 'wheels'>('drivetrain')
const activeTerrain = ref<'gravel' | 'road' | 'mud' | 'bikepacking'>('gravel')
const activeTab = ref<'components' | 'workshop' | 'box'>('components')
const brokenImages = reactive(new Set<string>())
const addedFeedback = ref(false)

// Table de géométrie & poids issue des spécifications réelles de velo.json
const geometryBySize: Record<string, { heightRange: string; handlebar: string; stem: string; crank: string; seatpost: string; weight: string }> = {
  XS: { heightRange: '154 – 165 cm', handlebar: '400 mm (flare 16°)', stem: '60 mm', crank: '165 mm', seatpost: '300 mm', weight: '10,50 kg' },
  S: { heightRange: '165 – 173 cm', handlebar: '420 mm (flare 16°)', stem: '70 mm', crank: '165 mm', seatpost: '300 mm', weight: '10,70 kg' },
  M: { heightRange: '173 – 180 cm', handlebar: '440 mm (flare 16°)', stem: '80 mm', crank: '172,5 mm', seatpost: '350 mm', weight: '10,88 kg' },
  L: { heightRange: '180 – 188 cm', handlebar: '440 mm (flare 16°)', stem: '90 mm', crank: '172,5 mm', seatpost: '350 mm', weight: '10,95 kg' },
  XL: { heightRange: '188 – 200 cm', handlebar: '460 mm (flare 16°)', stem: '100 mm', crank: '175 mm', seatpost: '350 mm', weight: '10,98 kg' },
  XXL: { heightRange: '196 – 205 cm', handlebar: '460 mm (flare 16°)', stem: '100 mm', crank: '175 mm', seatpost: '350 mm', weight: '11,15 kg' },
}

const currentSku = computed(() => props.product.sizes.find((s) => s.size === selectedSize.value) ?? props.product.sizes[0])
const currentGeometry = computed(() => geometryBySize[selectedSize.value] ?? geometryBySize.M!)

const displayedPrice = computed(() => {
  const base = currentSku.value?.price ?? props.product.price
  return purchaseMode.value === 'secondlife' ? Math.round(base * 0.78) : base
})

// Guide des tailles intelligent basé sur les bornes officielles du JSON + règle "entre 2 tailles"
const smartSizeResult = computed(() => {
  const h = riderHeight.value
  const bias = ridingStyle.value === 'comfort' ? -1.5 : 1.5
  const effective = h + bias
  let size = 'M'
  let borderNote = ''
  if (effective < 165) size = 'XS'
  else if (effective < 173) size = 'S'
  else if (effective < 180) size = 'M'
  else if (effective < 188) size = 'L'
  else if (effective <= 200) size = 'XL'
  else size = 'XXL'

  if ([165, 173, 180, 188].some((b) => Math.abs(h - b) <= 1)) {
    borderNote =
      ridingStyle.value === 'comfort'
        ? 'Vous êtes entre 2 tailles : taille inférieure privilégiée pour plus de maniabilité sur chemins gravel.'
        : 'Vous êtes entre 2 tailles : taille supérieure privilégiée pour une position plus allongée et roulante.'
  }
  return { size, borderNote, geo: geometryBySize[size] ?? geometryBySize.M! }
})

function applyRecommendedSize() {
  if (props.product.sizes.some((s) => s.size === smartSizeResult.value.size)) {
    selectedSize.value = smartSizeResult.value.size
  }
}

// Associe chaque zone cliquable du vélo aux vraies fonctionnalités du JSON
function findFunc(keyword: string, fallback: string) {
  const found = props.product.functionalities.find((f) => f.title.toLowerCase().includes(keyword.toLowerCase()))
  return found?.value ?? fallback
}

const bikeHotspots = computed(() => ({
  frame: {
    label: 'Cadre Aluminium 6061',
    chip: '1 870 g en M · Pneus jusqu’à 50 mm',
    detail: findFunc('cadre', 'Cadre aluminium 6061 double épaisseur léger et joueur, géométrie confort gravel.'),
  },
  fork: {
    label: 'Fourche Carbone + 3 inserts',
    chip: 'Rigidité & Bikepacking',
    detail: findFunc('fourche', 'Fourche carbone avec pivot aluminium et 3 inserts latéraux pour sacoches ou porte-bidons.'),
  },
  cockpit: {
    label: 'Poste de pilotage Gravel',
    chip: `Cintre ${currentGeometry.value.handlebar} · Potence ${currentGeometry.value.stem}`,
    detail: findFunc('pilotage', 'Cintre alu 6061 T6 flare 16°, reach 70 mm, drop 130 mm pour un contrôle optimal.'),
  },
  drivetrain: {
    label: 'Transmission SRAM Apex 1×12v',
    chip: `40T · Cassette 11/44T · Manivelles ${currentGeometry.value.crank}`,
    detail: findFunc('transmission', 'Mono plateau 40 dents et cassette 12 vitesses 11/44T SRAM Apex XPLR.'),
  },
  brakes: {
    label: 'Freins Hydrauliques SRAM Apex D1',
    chip: 'Disques Paceline 160 mm AV/AR',
    detail: findFunc('freinage', 'Freinage hydraulique à disques Flatmount 160 mm puissant et progressif par tous temps.'),
  },
  wheels: {
    label: 'Roues Alu & Pneus Hutchinson 45 mm',
    chip: '700×45C · Tubeless Ready',
    detail: findFunc('pneus', 'Roues alu 6069 Tubeless Ready montées en pneus Hutchinson Touareg 700×45C polyvalents.'),
  },
}))

// Simulateur de mise en situation terrain (bornes de pression réelles 2.5 - 3.5 bar du JSON)
const terrains = {
  gravel: {
    label: 'Gravel & Chemins',
    icon: '🪨',
    pressure: '2,8 bar (41 psi)',
    setup: 'Pneus 45 mm d’origine · Pression équilibrée rendement / grip',
    summary: 'Terrain de prédilection du GRVL AF : les pneus Hutchinson Touareg 45 mm filtrent le gravier et le cintre flare 16° sécurise les courbes.',
    scores: { confort: 94, rendement: 88, motricite: 92, chargement: 90 },
  },
  road: {
    label: 'Route & Bitume',
    icon: '🛣️',
    pressure: '3,4 bar (49 psi)',
    setup: 'Pression haute (max 3,5 bar) · Transmission 40×11 fluide',
    summary: 'La fourche carbone et le cadre alu 6061 double épaisseur offrent une belle nervosité sur les liaisons asphaltées.',
    scores: { confort: 85, rendement: 93, motricite: 80, chargement: 88 },
  },
  mud: {
    label: 'Sous-bois & Boue',
    icon: '🌲',
    pressure: '2,5 bar (38 psi)',
    setup: 'Passage Tubeless conseillé (valves 8551979) · Dégagement jusqu’à 50 mm',
    summary: 'Freins hydrauliques 160 mm constants sous la pluie et gros dégagement cadre/fourche jusqu’à 50 mm.',
    scores: { confort: 92, rendement: 76, motricite: 96, chargement: 82 },
  },
  bikepacking: {
    label: 'Bikepacking Multi-jours',
    icon: '🏕️',
    pressure: '3,1 bar (45 psi)',
    setup: '3 inserts fourche + porte-bagages · Charge max totale 110 kg',
    summary: 'Cadre et fourche compatibles garde-boue, porte-bagages et sacoches latérales. Pensez aux stickers de protection (réf. 8486947).',
    scores: { confort: 95, rendement: 82, motricite: 89, chargement: 98 },
  },
} as const

// Recommandations contextuelles directement basées sur les références citées dans velo.json !
const technicalAccessories = [
  {
    id: 'acc-tubeless-kit',
    name: 'Kit Tubeless : Valves (8551979) + Liquide Préventif (8363393)',
    brand: 'DECATHLON CYCLE',
    price: 24.99,
    reason: 'Références officielles recommandées pour passer les Hutchinson 45 mm en Tubeless',
    tag: 'Réf. fiche technique',
    icon: '🛞',
  },
  {
    id: 'acc-frame-stickers',
    name: 'Stickers de protection cadre transparents (réf. 8486947)',
    brand: 'VAN RYSEL',
    price: 14.99,
    reason: 'Protège la peinture beige crème sous les sangles de sacoches bikepacking',
    tag: 'Indispensable sacoches',
    icon: '🛡️',
  },
  {
    id: 'acc-spd-pedals',
    name: 'Pédales automatiques Gravel SPD double face',
    brand: 'VAN RYSEL',
    price: 39.99,
    reason: 'Livré avec pédales plates — recommandées pour exploiter le rendement du GRVL AF',
    tag: 'Gain rendement',
    icon: '⚡',
  },
  {
    id: 'acc-fork-bag',
    name: 'Sacoche étanche de fourche 4L + cage',
    brand: 'RIVERSIDE',
    price: 34.99,
    reason: 'Se visse directement sur les 3 inserts latéraux de la fourche carbone',
    tag: 'Aventure & Bikepacking',
    icon: '🎒',
  },
]

const boxItems = [
  'Pédales plates incluses (prêt à rouler)',
  '1 clé dynamométrique de précision',
  '1 éclairage avant et arrière',
  '1 sonnette + 2 cales de frein hydraulique',
  '1 tube de graisse pour tige de selle',
]

function formatPrice(price: number, currency = 'EUR') {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency,
    minimumFractionDigits: Number.isInteger(price) ? 0 : 2,
  }).format(price)
}

function activeImage() {
  const url = props.product.images[activeImageIndex.value] ?? props.product.image
  return url && !brokenImages.has(url) ? url : undefined
}

function addMainToCart() {
  const modeLabel = purchaseMode.value === 'secondlife' ? 'Seconde Vie (Atelier 100 pts)' : 'Neuf (Prêt atelier)'
  emit('addToCart', {
    id: `${props.product.id}-${selectedSize.value}-${purchaseMode.value}`,
    name: props.product.name,
    brand: props.product.brand,
    price: displayedPrice.value,
    quantity: 1,
    meta: `Taille ${selectedSize.value} · ${modeLabel}`,
    image: activeImage(),
  })
  addedFeedback.value = true
  setTimeout(() => (addedFeedback.value = false), 1500)
}
</script>

<template>
  <div class="tech-view">
    <div class="top-bar">
      <button class="back-btn" type="button" @click="emit('back')">← Retour au catalogue</button>
      <div class="mode-pill technical">
        <span class="pulse-dot" />
        Interface Équipement Technique · Studio Géométrie & Atelier
      </div>
    </div>

    <!-- Hero Pro Studio Sombre / Technique (contraste visuel fort vs mode Quotidien) -->
    <section class="studio-hero">
      <div class="studio-gallery">
        <div class="studio-photo">
          <img
            v-if="activeImage()"
            :src="activeImage()"
            :alt="product.name"
            @error="brokenImages.add(activeImage()!)"
          />
          <div v-else class="photo-fallback">🚲 Aperçu vélo indisponible</div>
          <span v-if="product.discountRate && purchaseMode === 'new'" class="promo-badge">
            -{{ product.discountRate }}%
          </span>
          <span v-else-if="purchaseMode === 'secondlife'" class="promo-badge eco">
            ♻️ SECONDE VIE
          </span>
        </div>

        <div v-if="product.images.length > 1" class="studio-thumbs">
          <button
            v-for="(img, idx) in product.images.slice(0, 8)"
            :key="img"
            type="button"
            class="s-thumb"
            :class="{ active: idx === activeImageIndex }"
            @click="activeImageIndex = idx"
          >
            <img v-if="!brokenImages.has(img)" :src="img" :alt="`Angle ${idx + 1}`" @error="brokenImages.add(img)" />
          </button>
        </div>

        <!-- Bandeau KPI technique temps réel selon la taille choisie -->
        <div class="kpi-strip">
          <div class="kpi">
            <span>Poids ({{ selectedSize }})</span>
            <strong>{{ currentGeometry.weight }}</strong>
          </div>
          <div class="kpi">
            <span>Transmission</span>
            <strong>SRAM Apex 1×12v</strong>
          </div>
          <div class="kpi">
            <span>Freinage</span>
            <strong>Hydr. 160 mm</strong>
          </div>
          <div class="kpi">
            <span>Charge max</span>
            <strong>110 kg</strong>
          </div>
        </div>
      </div>

      <div class="studio-config">
        <div class="studio-meta">
          <span class="brand-badge">{{ product.brand }}</span>
          <span class="cat-badge">{{ product.natureLabel || product.category }}</span>
          <span v-if="product.rating" class="studio-rating">
            ★ {{ product.rating.toFixed(1) }} ({{ product.reviewCount }} avis)
          </span>
        </div>

        <h2 class="studio-title">{{ product.name }}</h2>
        <p class="studio-catchline">{{ product.catchline }}</p>

        <!-- Toggle Neuf vs Seconde Vie (Niveau 2 : Écosystème circulaire) -->
        <div class="lifecycle-toggle">
          <button
            type="button"
            class="lc-btn"
            :class="{ active: purchaseMode === 'new' }"
            @click="purchaseMode = 'new'"
          >
            <strong>Neuf</strong>
            <span>{{ formatPrice(currentSku?.price ?? product.price) }}</span>
          </button>
          <button
            type="button"
            class="lc-btn secondlife"
            :class="{ active: purchaseMode === 'secondlife' }"
            @click="purchaseMode = 'secondlife'"
          >
            <strong>♻️ Seconde Vie</strong>
            <span>~{{ formatPrice(Math.round((currentSku?.price ?? product.price) * 0.78)) }} · Contrôlé 100 pts</span>
          </button>
        </div>

        <!-- Sélecteur de tailles avec disponibilité ATELIER réelle -->
        <div class="size-section">
          <div class="size-head">
            <span>Taille du cadre : <strong>{{ selectedSize }}</strong> ({{ currentGeometry.heightRange }})</span>
            <span class="atelier-pill" :class="currentSku && currentSku.storeCount > 0 ? 'ok' : 'online'">
              <template v-if="currentSku && currentSku.storeCount > 0">
                🔧 {{ currentSku.storeCount }} atelier{{ currentSku.storeCount > 1 ? 's' : '' }} en stock
              </template>
              <template v-else>
                📦 Préparation atelier sur commande (48h)
              </template>
            </span>
          </div>

          <div class="bike-sizes">
            <button
              v-for="sku in product.sizes"
              :key="sku.size"
              type="button"
              class="bike-size-btn"
              :class="{ active: selectedSize === sku.size }"
              @click="selectedSize = sku.size"
            >
              <strong>{{ sku.size }}</strong>
              <small>{{ sku.storeCount > 0 ? `${sku.storeCount} mag.` : 'En ligne' }}</small>
            </button>
          </div>

          <div class="atelier-banner">
            <span>🛠️</span>
            <div>
              <strong>Service Atelier Decathlon inclus</strong>
              <p>Montage complet, réglage dérailleur SRAM 12v, contrôle freins hydrauliques et révision offerte sous 6 mois.</p>
            </div>
          </div>
        </div>

        <!-- Prix & CTA -->
        <div class="studio-cta">
          <div class="price-col">
            <div class="price-line">
              <span class="studio-price">{{ formatPrice(displayedPrice, product.currency) }}</span>
              <span v-if="purchaseMode === 'new' && currentSku?.previousPrice" class="studio-old">
                {{ formatPrice(currentSku.previousPrice, product.currency) }}
              </span>
            </div>
            <small v-if="purchaseMode === 'secondlife'">
              Économisez ~{{ formatPrice((currentSku?.price ?? product.price) - displayedPrice) }} · Garantie 2 ans atelier
            </small>
            <small v-else>
              Livraison & retrait atelier sous 48h · Garantie {{ product.guaranteeYears ?? 2 }} ans
            </small>
          </div>
          <button type="button" class="studio-buy-btn" @click="addMainToCart">
            {{ addedFeedback ? '✓ Ajouté au panier !' : purchaseMode === 'secondlife' ? 'Réserver en Seconde Vie' : 'Ajouter au panier' }}
          </button>
        </div>
      </div>
    </section>

    <!-- Niveau 2 : Guide des tailles morphologique + Simulateur Terrain côte à côte -->
    <div class="interactive-row">
      <!-- Guide des tailles intelligent -->
      <section class="card">
        <div class="card-head">
          <h3>📏 Guide des Tailles & Morphologie Intelligent</h3>
          <span class="badge-blue">Calcul cotes en direct</span>
        </div>

        <div class="slider-control">
          <div class="slider-label">
            <label for="decathlon-rider-height">Votre taille :</label>
            <strong class="height-val">{{ riderHeight }} cm</strong>
          </div>
          <input id="decathlon-rider-height" v-model.number="riderHeight" type="range" min="154" max="202" step="1" />
          <div class="ticks">
            <span>154 cm (XS)</span><span>173 cm (M)</span><span>188 cm (L)</span><span>200 cm (XL)</span>
          </div>
        </div>

        <div class="style-toggle">
          <button
            type="button"
            :class="{ active: ridingStyle === 'comfort' }"
            @click="ridingStyle = 'comfort'"
          >
            🌿 Confort & Maniabilité (chemins)
          </button>
          <button
            type="button"
            :class="{ active: ridingStyle === 'sport' }"
            @click="ridingStyle = 'sport'"
          >
            ⚡ Position Sportive & Rendement
          </button>
        </div>

        <div class="reco-box">
          <div class="reco-left">
            <span class="reco-tag">Taille recommandée</span>
            <div class="reco-size">{{ smartSizeResult.size }}</div>
            <small>{{ smartSizeResult.geo.heightRange }}</small>
          </div>
          <div class="reco-specs">
            <div><span>Cintre :</span> <strong>{{ smartSizeResult.geo.handlebar }}</strong></div>
            <div><span>Potence :</span> <strong>{{ smartSizeResult.geo.stem }}</strong></div>
            <div><span>Manivelles :</span> <strong>{{ smartSizeResult.geo.crank }}</strong></div>
            <div><span>Poids vélo :</span> <strong>{{ smartSizeResult.geo.weight }}</strong></div>
          </div>
          <button type="button" class="apply-reco-btn" @click="applyRecommendedSize">
            Appliquer {{ smartSizeResult.size }}
          </button>
        </div>
        <p v-if="smartSizeResult.borderNote" class="border-tip">💡 {{ smartSizeResult.borderNote }}</p>
      </section>

      <!-- Simulateur de mise en situation terrain -->
      <section class="card">
        <div class="card-head">
          <h3>🏔️ Mise en Situation Terrain & Pression Pneus</h3>
          <span class="badge-amber">2,5 – 3,5 bar</span>
        </div>

        <div class="terrain-pills">
          <button
            v-for="(t, key) in terrains"
            :key="key"
            type="button"
            class="terrain-btn"
            :class="{ active: activeTerrain === key }"
            @click="activeTerrain = key"
          >
            {{ t.icon }} {{ t.label }}
          </button>
        </div>

        <div class="terrain-detail">
          <div class="pressure-box">
            <span>Pression conseillée</span>
            <strong>{{ terrains[activeTerrain].pressure }}</strong>
          </div>
          <p class="terrain-setup">{{ terrains[activeTerrain].setup }}</p>
          <p class="terrain-summary">{{ terrains[activeTerrain].summary }}</p>

          <div class="score-bars">
            <div v-for="(val, label) in terrains[activeTerrain].scores" :key="label" class="score-row">
              <span class="score-name">{{ label }}</span>
              <div class="bar-track">
                <div class="bar-fill" :style="{ width: val + '%' }" />
              </div>
              <strong>{{ val }}%</strong>
            </div>
          </div>
        </div>
      </section>
    </div>

    <!-- Niveau 1 : Explorateur interactif de Géométrie, Composants, Atelier & Boîte -->
    <section class="card deep-dive">
      <div class="tabs-header">
        <button
          type="button"
          class="tab-btn"
          :class="{ active: activeTab === 'components' }"
          @click="activeTab = 'components'"
        >
          🚲 Géométrie & Composants Interactifs
        </button>
        <button
          type="button"
          class="tab-btn"
          :class="{ active: activeTab === 'workshop' }"
          @click="activeTab = 'workshop'"
        >
          ♻️ Réparabilité, Pièces & Atelier
        </button>
        <button
          type="button"
          class="tab-btn"
          :class="{ active: activeTab === 'box' }"
          @click="activeTab = 'box'"
        >
          📦 Dans la boîte, Notice & Tests ISO 4210
        </button>
      </div>

      <!-- Onglet 1 : Schéma vélo cliquable + fiche composant -->
      <div v-if="activeTab === 'components'" class="bike-explorer">
        <div class="svg-stage">
          <svg viewBox="0 0 420 245" class="bike-svg" aria-label="Schéma interactif vélo gravel">
            <!-- Sol subtil -->
            <line x1="26" y1="216" x2="394" y2="216" stroke="#cbd5e1" stroke-width="2" stroke-dasharray="6 5" />

            <!-- Roue arrière & avant -->
            <circle cx="96" cy="162" r="52" fill="none" stroke="#1e293b" stroke-width="8" />
            <circle cx="96" cy="162" r="42" fill="none" stroke="#94a3b8" stroke-width="2" />
            <circle cx="96" cy="162" r="10" fill="#cbd5e1" stroke="#334155" stroke-width="2" />

            <circle cx="322" cy="162" r="52" fill="none" stroke="#1e293b" stroke-width="8" />
            <circle cx="322" cy="162" r="42" fill="none" stroke="#94a3b8" stroke-width="2" />
            <circle cx="322" cy="162" r="10" fill="#cbd5e1" stroke="#334155" stroke-width="2" />

            <!-- Cadre Gravel Beige Crème (#decdbb) -->
            <path
              d="M96 162 L182 162 L274 86 L154 90 Z M182 162 L154 90"
              fill="none"
              stroke="#c9b197"
              stroke-width="7"
              stroke-linejoin="round"
            />
            <!-- Tige de selle & Selle -->
            <line x1="154" y1="90" x2="142" y2="54" stroke="#1e293b" stroke-width="5" />
            <path d="M122 52 L162 52" stroke="#0f172a" stroke-width="7" stroke-linecap="round" />

            <!-- Fourche Carbone -->
            <line x1="274" y1="86" x2="322" y2="162" stroke="#1e293b" stroke-width="6.5" stroke-linecap="round" />
            <!-- 3 inserts bikepacking sur la fourche -->
            <circle cx="292" cy="115" r="2.2" fill="#38bdf8" />
            <circle cx="299" cy="126" r="2.2" fill="#38bdf8" />
            <circle cx="306" cy="137" r="2.2" fill="#38bdf8" />

            <!-- Potence & Cintre Gravel Dropbar -->
            <path
              d="M274 86 L268 62 L294 60 C312 60 314 82 296 86"
              fill="none"
              stroke="#0f172a"
              stroke-width="5.5"
              stroke-linecap="round"
            />

            <!-- Plateau / Transmission -->
            <circle cx="182" cy="162" r="17" fill="#334155" stroke="#0f172a" stroke-width="2" />
            <line x1="96" y1="154" x2="182" y2="145" stroke="#475569" stroke-width="2" />
            <line x1="96" y1="170" x2="182" y2="179" stroke="#475569" stroke-width="2" />

            <!-- Hotspots cliquables -->
            <g class="hs" :class="{ active: activeHotspot === 'frame' }" @click="activeHotspot = 'frame'">
              <circle cx="212" cy="110" r="13" />
              <text x="212" y="114" text-anchor="middle">1</text>
            </g>
            <g class="hs" :class="{ active: activeHotspot === 'fork' }" @click="activeHotspot = 'fork'">
              <circle cx="296" cy="124" r="13" />
              <text x="296" y="128" text-anchor="middle">2</text>
            </g>
            <g class="hs" :class="{ active: activeHotspot === 'cockpit' }" @click="activeHotspot = 'cockpit'">
              <circle cx="294" cy="64" r="13" />
              <text x="294" y="68" text-anchor="middle">3</text>
            </g>
            <g class="hs" :class="{ active: activeHotspot === 'drivetrain' }" @click="activeHotspot = 'drivetrain'">
              <circle cx="182" cy="162" r="13" />
              <text x="182" y="166" text-anchor="middle">4</text>
            </g>
            <g class="hs" :class="{ active: activeHotspot === 'brakes' }" @click="activeHotspot = 'brakes'">
              <circle cx="96" cy="162" r="13" />
              <text x="96" y="166" text-anchor="middle">5</text>
            </g>
            <g class="hs" :class="{ active: activeHotspot === 'wheels' }" @click="activeHotspot = 'wheels'">
              <circle cx="348" cy="194" r="13" />
              <text x="348" y="198" text-anchor="middle">6</text>
            </g>
          </svg>

          <div class="hotspot-pills">
            <button
              v-for="(item, key, idx) in bikeHotspots"
              :key="key"
              type="button"
              class="hs-pill"
              :class="{ active: activeHotspot === key }"
              @click="activeHotspot = key"
            >
              <span>{{ idx + 1 }}</span> {{ item.label }}
            </button>
          </div>
        </div>

        <div class="component-panel">
          <span class="comp-chip">{{ bikeHotspots[activeHotspot].chip }}</span>
          <h4>{{ bikeHotspots[activeHotspot].label }}</h4>
          <p class="comp-text">{{ bikeHotspots[activeHotspot].detail }}</p>

          <div v-if="product.specs.length" class="specs-mini-grid">
            <div v-for="sp in product.specs.slice(0, 8)" :key="sp.label" class="spec-cell">
              <span>{{ sp.label }}</span>
              <strong>{{ sp.value }}</strong>
            </div>
          </div>
        </div>
      </div>

      <!-- Onglet 2 : Réparabilité, Pièces détachées & Seconde Vie -->
      <div v-else-if="activeTab === 'workshop'" class="workshop-grid">
        <div class="ws-box">
          <h4>♻️ Programme Seconde Vie & Reprise Cycle</h4>
          <p>
            Faites reprendre votre ancien vélo en atelier Decathlon et bénéficiez immédiatement d'un bon d'achat
            pour financer votre GRVL AF, ou optez pour un modèle reconditionné contrôlé en 100 points.
          </p>
          <div class="ws-badges">
            <span>✓ 100 points de contrôle sécurité</span>
            <span>✓ Garantie 2 ans</span>
            <span>✓ 33 magasins/ateliers sur les tailles en stock</span>
          </div>
        </div>

        <div class="ws-box">
          <h4>🔧 Réparabilité & Pièces Détachées</h4>
          <p>
            Standard universel BSA 68 mm, patte de dérailleur remplaçable, axes traversants 12×100 / 12×142 et
            plaquettes SRAM organiques disponibles en atelier Decathlon.
          </p>
          <p v-if="product.maintenanceAdv" class="advice-text">
            <strong>Entretien :</strong> {{ product.maintenanceAdv }}
          </p>
          <p v-if="product.storageAdv" class="advice-text">
            <strong>Stockage :</strong> {{ product.storageAdv }}
          </p>
          <a
            v-if="product.sparePartsUrl"
            :href="product.sparePartsUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="ext-link"
          >
            Accéder aux pièces détachées officielles ↗
          </a>
        </div>
      </div>

      <!-- Onglet 3 : Dans la boîte, Notice & Tests ISO 4210 -->
      <div v-else class="workshop-grid">
        <div class="ws-box">
          <h4>📦 Contenu livré avec le GRVL AF</h4>
          <ul class="box-list">
            <li v-for="item in boxItems" :key="item">{{ item }}</li>
          </ul>
          <p v-if="product.usageRestriction" class="warn-note">
            ⚠️ {{ product.usageRestriction }}
          </p>
          <a
            v-if="product.noticeUrl"
            :href="product.noticeUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="ext-link"
          >
            Télécharger la notice officielle (PDF) ↗
          </a>
        </div>

        <div class="ws-box">
          <h4>🧪 Tests Laboratoire (ISO 4210) & Terrain</h4>
          <p class="lab-text">{{ product.labTests }}</p>
        </div>
      </div>
    </section>

    <!-- Niveau 2 : Recommandation contextuelle d'accessoires (vraies références du JSON) -->
    <section class="card">
      <div class="card-head">
        <h3>🎒 Accessoires & Upgrades Recommandés pour le GRVL AF</h3>
        <span class="badge-blue">Références issues de la fiche technique</span>
      </div>

      <div class="acc-grid">
        <div v-for="acc in technicalAccessories" :key="acc.id" class="acc-card">
          <div class="acc-icon">{{ acc.icon }}</div>
          <div class="acc-body">
            <span class="acc-tag">{{ acc.brand }} · {{ acc.tag }}</span>
            <strong>{{ acc.name }}</strong>
            <small>{{ acc.reason }}</small>
          </div>
          <div class="acc-cta">
            <span class="acc-price">{{ formatPrice(acc.price) }}</span>
            <button
              type="button"
              class="acc-btn"
              @click="emit('addToCart', { id: acc.id, name: acc.name, brand: acc.brand, price: acc.price, quantity: 1, meta: acc.tag })"
            >
              + Ajouter
            </button>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.tech-view {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.top-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.back-btn {
  border: none;
  background: #e0e7ff;
  color: #3643ba;
  font-weight: 700;
  font-size: 0.88rem;
  padding: 8px 15px;
  border-radius: 999px;
  cursor: pointer;
}
.back-btn:hover { background: #c7d2fe; }

.mode-pill.technical {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 0.8rem;
  font-weight: 700;
  padding: 6px 14px;
  border-radius: 999px;
  background: #0f172a;
  color: #e2e8f0;
  border: 1px solid #334155;
}
.pulse-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #38bdf8;
}

/* Studio Hero Technique */
.studio-hero {
  background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
  color: #f8fafc;
  border-radius: 18px;
  padding: 22px;
  display: grid;
  grid-template-columns: 1.05fr 1fr;
  gap: 24px;
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.22);
}

.studio-photo {
  position: relative;
  background: #ffffff;
  border-radius: 14px;
  aspect-ratio: 4 / 3;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 14px;
  overflow: hidden;
}
.studio-photo img { width: 100%; height: 100%; object-fit: contain; }
.photo-fallback { color: #475569; font-weight: 700; }

.promo-badge {
  position: absolute;
  top: 12px;
  left: 12px;
  background: #e21a2c;
  color: #fff;
  font-weight: 900;
  font-size: 0.84rem;
  padding: 5px 11px;
  border-radius: 8px;
}
.promo-badge.eco { background: #15803d; }

.studio-thumbs {
  display: flex;
  gap: 8px;
  margin-top: 10px;
  overflow-x: auto;
}
.s-thumb {
  width: 56px;
  height: 56px;
  border-radius: 8px;
  border: 2px solid rgba(255, 255, 255, 0.16);
  background: #fff;
  padding: 3px;
  cursor: pointer;
  flex-shrink: 0;
}
.s-thumb.active { border-color: #38bdf8; }
.s-thumb img { width: 100%; height: 100%; object-fit: contain; }

.kpi-strip {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
  margin-top: 12px;
}
.kpi {
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 10px;
  padding: 8px 10px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.kpi span { font-size: 0.68rem; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.04em; }
.kpi strong { font-size: 0.84rem; color: #ffffff; }

.studio-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}
.brand-badge {
  background: #38bdf8;
  color: #0f172a;
  font-weight: 900;
  font-size: 0.74rem;
  padding: 4px 10px;
  border-radius: 6px;
}
.cat-badge {
  background: rgba(255, 255, 255, 0.12);
  color: #e2e8f0;
  font-weight: 700;
  font-size: 0.76rem;
  padding: 4px 10px;
  border-radius: 6px;
}
.studio-rating {
  margin-left: auto;
  font-weight: 700;
  font-size: 0.84rem;
  color: #fbbf24;
}

.studio-title {
  margin: 0 0 8px;
  font-size: 1.48rem;
  line-height: 1.2;
  color: #ffffff;
}
.studio-catchline {
  margin: 0 0 14px;
  font-size: 0.88rem;
  color: #cbd5e1;
  line-height: 1.48;
  white-space: pre-line;
}

.lifecycle-toggle {
  display: grid;
  grid-template-columns: 1fr 1.25fr;
  gap: 8px;
  margin-bottom: 14px;
}
.lc-btn {
  border: 1.5px solid rgba(255, 255, 255, 0.16);
  background: rgba(255, 255, 255, 0.06);
  color: #e2e8f0;
  border-radius: 10px;
  padding: 9px 12px;
  text-align: left;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.lc-btn strong { font-size: 0.88rem; }
.lc-btn span { font-size: 0.74rem; opacity: 0.85; }
.lc-btn.active {
  border-color: #38bdf8;
  background: rgba(56, 189, 248, 0.16);
  color: #ffffff;
}
.lc-btn.secondlife.active {
  border-color: #34d399;
  background: rgba(16, 185, 129, 0.2);
}

.size-section {
  margin-bottom: 14px;
}
.size-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 0.82rem;
  color: #cbd5e1;
  margin-bottom: 8px;
}
.atelier-pill {
  font-size: 0.75rem;
  font-weight: 700;
  padding: 3px 9px;
  border-radius: 999px;
}
.atelier-pill.ok { background: rgba(16, 185, 129, 0.2); color: #6ee7b7; }
.atelier-pill.online { background: rgba(56, 189, 248, 0.18); color: #7dd3fc; }

.bike-sizes {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 6px;
  margin-bottom: 10px;
}
.bike-size-btn {
  border: 1.5px solid rgba(255, 255, 255, 0.2);
  background: rgba(255, 255, 255, 0.06);
  color: #f8fafc;
  border-radius: 9px;
  padding: 7px 4px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1px;
}
.bike-size-btn strong { font-size: 0.9rem; }
.bike-size-btn small { font-size: 0.66rem; color: #94a3b8; }
.bike-size-btn.active {
  background: #38bdf8;
  border-color: #38bdf8;
  color: #0f172a;
}
.bike-size-btn.active small { color: #0f172a; font-weight: 700; }

.atelier-banner {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  background: rgba(255, 255, 255, 0.07);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 10px;
  padding: 10px 12px;
  font-size: 0.8rem;
}
.atelier-banner p { margin: 2px 0 0; color: #cbd5e1; line-height: 1.38; }

.studio-cta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-top: 12px;
  border-top: 1px solid rgba(255, 255, 255, 0.14);
  flex-wrap: wrap;
}
.price-line { display: flex; align-items: baseline; gap: 10px; }
.studio-price {
  background: #ffea28;
  color: #0f172a;
  font-weight: 900;
  font-size: 1.48rem;
  padding: 4px 12px;
  border-radius: 8px;
}
.studio-old {
  font-size: 0.95rem;
  color: #94a3b8;
  text-decoration: line-through;
}
.price-col small { display: block; margin-top: 4px; font-size: 0.76rem; color: #94a3b8; }

.studio-buy-btn {
  border: none;
  background: #38bdf8;
  color: #0f172a;
  font-weight: 900;
  font-size: 0.95rem;
  padding: 13px 22px;
  border-radius: 10px;
  cursor: pointer;
  transition: transform 0.15s, background 0.15s;
}
.studio-buy-btn:hover { background: #7dd3fc; transform: translateY(-1px); }

/* Cards Niveau 2 */
.interactive-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 18px;
}

.card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  padding: 18px 20px;
}
.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 14px;
  flex-wrap: wrap;
}
.card-head h3 { margin: 0; font-size: 1.02rem; color: #0f172a; }
.badge-blue {
  background: #eef2ff;
  color: #3643ba;
  font-size: 0.74rem;
  font-weight: 800;
  padding: 3px 10px;
  border-radius: 999px;
}
.badge-amber {
  background: #fef3c7;
  color: #b45309;
  font-size: 0.74rem;
  font-weight: 800;
  padding: 3px 10px;
  border-radius: 999px;
}

.slider-control { margin-bottom: 12px; }
.slider-label {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.86rem;
  margin-bottom: 6px;
}
.height-val {
  font-size: 1.15rem;
  color: #3643ba;
}
.slider-control input[type='range'] { width: 100%; accent-color: #3643ba; }
.ticks {
  display: flex;
  justify-content: space-between;
  font-size: 0.72rem;
  color: #64748b;
}

.style-toggle {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin-bottom: 12px;
}
.style-toggle button {
  border: 1.5px solid #cbd5e1;
  background: #f8fafc;
  color: #334155;
  border-radius: 9px;
  padding: 7px 10px;
  font-size: 0.78rem;
  font-weight: 700;
  cursor: pointer;
}
.style-toggle button.active {
  border-color: #3643ba;
  background: #eef2ff;
  color: #3643ba;
}

.reco-box {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 12px;
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
}
.reco-left {
  text-align: center;
  min-width: 82px;
}
.reco-tag { display: block; font-size: 0.68rem; font-weight: 700; color: #64748b; text-transform: uppercase; }
.reco-size {
  font-size: 1.8rem;
  font-weight: 900;
  color: #3643ba;
  line-height: 1.1;
}
.reco-left small { font-size: 0.72rem; color: #475569; }
.reco-specs {
  flex: 1;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px 10px;
  font-size: 0.78rem;
  color: #475569;
}
.reco-specs strong { color: #0f172a; }
.apply-reco-btn {
  border: none;
  background: #3643ba;
  color: #fff;
  font-weight: 800;
  font-size: 0.8rem;
  padding: 8px 14px;
  border-radius: 999px;
  cursor: pointer;
}
.border-tip {
  margin: 10px 0 0;
  font-size: 0.8rem;
  background: #eff6ff;
  color: #1e40af;
  padding: 7px 10px;
  border-radius: 8px;
}

/* Simulateur Terrain */
.terrain-pills {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  margin-bottom: 12px;
}
.terrain-btn {
  border: 1px solid #cbd5e1;
  background: #f8fafc;
  color: #334155;
  font-size: 0.78rem;
  font-weight: 700;
  padding: 6px 11px;
  border-radius: 999px;
  cursor: pointer;
}
.terrain-btn.active {
  background: #0f172a;
  border-color: #0f172a;
  color: #fff;
}

.pressure-box {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #fffbeb;
  border: 1px solid #fde68a;
  border-radius: 10px;
  padding: 8px 12px;
  margin-bottom: 8px;
  font-size: 0.84rem;
}
.pressure-box strong { color: #b45309; font-size: 0.96rem; }
.terrain-setup { margin: 0 0 6px; font-size: 0.82rem; font-weight: 700; color: #3643ba; }
.terrain-summary { margin: 0 0 12px; font-size: 0.83rem; color: #475569; line-height: 1.42; }

.score-bars { display: flex; flex-direction: column; gap: 6px; }
.score-row {
  display: grid;
  grid-template-columns: 88px 1fr 38px;
  align-items: center;
  gap: 8px;
  font-size: 0.78rem;
}
.score-name { text-transform: capitalize; color: #475569; font-weight: 600; }
.bar-track { height: 7px; background: #e2e8f0; border-radius: 999px; overflow: hidden; }
.bar-fill { height: 100%; background: linear-gradient(90deg, #3643ba, #0ea5e9); border-radius: 999px; transition: width 0.25s ease; }

/* Explorateur Géométrie & Onglets */
.tabs-header {
  display: flex;
  gap: 8px;
  border-bottom: 1px solid #e2e8f0;
  padding-bottom: 12px;
  margin-bottom: 16px;
  flex-wrap: wrap;
}
.tab-btn {
  border: 1px solid #cbd5e1;
  background: #f8fafc;
  color: #334155;
  font-weight: 700;
  font-size: 0.84rem;
  padding: 8px 14px;
  border-radius: 999px;
  cursor: pointer;
}
.tab-btn.active {
  background: #3643ba;
  border-color: #3643ba;
  color: #fff;
}

.bike-explorer {
  display: grid;
  grid-template-columns: 1.05fr 1fr;
  gap: 20px;
  align-items: start;
}
.svg-stage {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 14px;
}
.bike-svg { width: 100%; height: auto; display: block; }
.hs { cursor: pointer; }
.hs circle {
  fill: #ffffff;
  stroke: #3643ba;
  stroke-width: 2.5;
  transition: fill 0.15s;
}
.hs text { fill: #3643ba; font-size: 12px; font-weight: 900; pointer-events: none; }
.hs.active circle { fill: #3643ba; }
.hs.active text { fill: #ffffff; }

.hotspot-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 10px;
}
.hs-pill {
  border: 1px solid #cbd5e1;
  background: #fff;
  color: #334155;
  font-size: 0.74rem;
  font-weight: 700;
  padding: 4px 9px;
  border-radius: 999px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.hs-pill span {
  background: #eef2ff;
  color: #3643ba;
  width: 17px;
  height: 17px;
  border-radius: 50%;
  display: inline-grid;
  place-items: center;
  font-size: 0.7rem;
}
.hs-pill.active {
  background: #3643ba;
  border-color: #3643ba;
  color: #fff;
}
.hs-pill.active span { background: #fff; color: #3643ba; }

.comp-chip {
  display: inline-block;
  background: #eef2ff;
  color: #3643ba;
  font-size: 0.76rem;
  font-weight: 800;
  padding: 4px 10px;
  border-radius: 6px;
  margin-bottom: 8px;
}
.component-panel h4 { margin: 0 0 8px; font-size: 1.12rem; color: #0f172a; }
.comp-text {
  margin: 0 0 14px;
  font-size: 0.85rem;
  color: #475569;
  line-height: 1.5;
  white-space: pre-line;
  max-height: 185px;
  overflow-y: auto;
}
.specs-mini-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
}
.spec-cell {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 7px 10px;
  display: flex;
  flex-direction: column;
}
.spec-cell span { font-size: 0.7rem; color: #64748b; }
.spec-cell strong { font-size: 0.82rem; color: #0f172a; }

.workshop-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}
.ws-box {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 14px 16px;
}
.ws-box h4 { margin: 0 0 8px; font-size: 0.98rem; color: #0f172a; }
.ws-box p { margin: 0 0 10px; font-size: 0.85rem; color: #475569; line-height: 1.48; }
.lab-text { white-space: pre-line; }
.advice-text { font-size: 0.82rem; }
.ws-badges { display: flex; flex-wrap: wrap; gap: 6px; }
.ws-badges span {
  background: #ecfdf5;
  color: #166534;
  font-size: 0.76rem;
  font-weight: 700;
  padding: 4px 9px;
  border-radius: 6px;
}
.box-list { margin: 0 0 10px; padding-left: 18px; font-size: 0.85rem; color: #334155; line-height: 1.5; }
.warn-note {
  background: #fef2f2;
  color: #b91c1c;
  padding: 7px 10px;
  border-radius: 8px;
  font-weight: 600;
  font-size: 0.8rem;
}
.ext-link {
  display: inline-block;
  color: #3643ba;
  font-weight: 800;
  font-size: 0.84rem;
  text-decoration: none;
}
.ext-link:hover { text-decoration: underline; }

/* Accessoires */
.acc-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(245px, 1fr));
  gap: 12px;
}
.acc-card {
  border: 1px solid #e2e8f0;
  background: #f8fafc;
  border-radius: 12px;
  padding: 12px;
  display: flex;
  align-items: center;
  gap: 12px;
}
.acc-icon { font-size: 1.6rem; flex-shrink: 0; }
.acc-body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.acc-tag { font-size: 0.69rem; font-weight: 800; color: #3643ba; }
.acc-body strong { font-size: 0.84rem; color: #0f172a; line-height: 1.25; }
.acc-body small { font-size: 0.74rem; color: #64748b; line-height: 1.3; }
.acc-cta { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; flex-shrink: 0; }
.acc-price { font-weight: 800; font-size: 0.86rem; color: #0f172a; }
.acc-btn {
  border: 1px solid #3643ba;
  background: #fff;
  color: #3643ba;
  font-weight: 700;
  font-size: 0.75rem;
  padding: 4px 10px;
  border-radius: 999px;
  cursor: pointer;
}
.acc-btn:hover { background: #3643ba; color: #fff; }

@media (max-width: 880px) {
  .studio-hero, .interactive-row, .bike-explorer, .workshop-grid { grid-template-columns: 1fr; }
  .kpi-strip { grid-template-columns: repeat(2, 1fr); }
  .bike-sizes { grid-template-columns: repeat(3, 1fr); }
}
</style>
