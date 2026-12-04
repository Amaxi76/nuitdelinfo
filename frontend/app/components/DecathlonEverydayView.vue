<script setup lang="ts">
import type { DecathlonProduct } from '~~/shared/types/decathlon'

export interface CartAddPayload {
  id: string
  name: string
  brand: string
  price: number
  quantity: number
  meta: string
  image?: string
}

const props = defineProps<{
  product: DecathlonProduct
}>()

const emit = defineEmits<{
  back: []
  selectVariant: [variantId: string]
  addToCart: [item: CartAddPayload]
}>()

const activeImageIndex = ref(0)
const selectedSize = ref<string>(props.product.sizes.find((s) => s.inStock)?.size ?? props.product.sizes[0]?.size ?? 'Unique')
const packCount = ref(1)
const shoeSizeInput = ref(41)
const activeSockZone = ref<'heel' | 'toe' | 'sole' | 'cuff'>('heel')
const activeCourt = ref<'tennis' | 'padel' | 'badminton' | 'training'>('tennis')
const brokenImages = reactive(new Set<string>())
const addedFeedback = ref(false)

watch(
  () => props.product.id,
  () => {
    activeImageIndex.value = 0
    selectedSize.value = props.product.sizes.find((s) => s.inStock)?.size ?? props.product.sizes[0]?.size ?? 'Unique'
  },
)

const pairsPerPack = computed(() => props.product.packSize ?? 3)
const totalPairs = computed(() => pairsPerPack.value * packCount.value)
const currentSku = computed(() => props.product.sizes.find((s) => s.size === selectedSize.value) ?? props.product.sizes[0])
const unitPackPrice = computed(() => currentSku.value?.price ?? props.product.price)
const totalPrice = computed(() => unitPackPrice.value * packCount.value)
const pricePerPair = computed(() => totalPrice.value / totalPairs.value)

// Guide des tailles intelligent : mappe la pointure EU vers la tranche SKU exacte
const recommendedSize = computed(() => {
  const eu = shoeSizeInput.value
  for (const sku of props.product.sizes) {
    const parts = sku.size.split('/')
    if (parts.length === 2) {
      const min = Number.parseInt(parts[0]!.trim(), 10)
      const max = Number.parseInt(parts[1]!.trim(), 10)
      if (Number.isFinite(min) && Number.isFinite(max) && eu >= min && eu <= max) return sku
    }
  }
  return props.product.sizes[0]
})

function applySmartSize() {
  if (recommendedSize.value) {
    selectedSize.value = recommendedSize.value.size
  }
}

const sockZones = {
  heel: {
    title: 'Talon renforcé bouclette',
    badge: 'Anti-abrasion',
    text: 'Épaisseur de coton bouclette doublée au talon pour absorber les chocs des reprises d’appuis et limiter l’usure prématurée.',
  },
  toe: {
    title: 'Pointe renforcée',
    badge: 'Anti-frottement',
    text: 'Zone d’orteils tricotée plus dense pour résister aux freinages brusques dans la chaussure et limiter les ampoules.',
  },
  sole: {
    title: 'Plante du pied confort',
    badge: 'Amorti coton 79%',
    text: 'Tissu bouclette moelleux sous toute la voûte plantaire : absorbe la transpiration et assure un contact doux.',
  },
  cuff: {
    title: 'Tige haute & maintien élasthanne',
    badge: 'Tenue parfaite',
    text: 'Chaussette formée anatomiquement avec 1 % d’élasthanne pour rester bien en place sans glisser ni comprimer le mollet.',
  },
} as const

const courtScenarios = {
  tennis: {
    label: 'Tennis (Dur / Terre)',
    icon: '🎾',
    stress: 'Frottements latéraux intenses',
    benefit: 'Renforts talon/pointe testés sur glissades et changements d’appuis répétés.',
    tip: 'Prévoyez un lot de 6 paires (2 lots) pour enchaîner entraînements et matchs sans manquer.',
  },
  padel: {
    label: 'Padel',
    icon: '🏓',
    stress: 'Appuis courts & rotations rapides',
    benefit: 'La tige haute protège la malléole et le maintien élasthanne évite les plis dans la chaussure.',
    tip: 'Idéal en coloris noir fumé sur pistes sablées.',
  },
  badminton: {
    label: 'Badminton',
    icon: '🏸',
    stress: 'Fentes dynamiques en salle',
    benefit: 'La bouclette sous la plante absorbe les chocs sur parquet indoor.',
    tip: 'Lavage délicat à 40°C max pour préserver la souplesse de la bouclette.',
  },
  training: {
    label: 'Quotidien & Fitness',
    icon: '🏋️',
    stress: 'Confort longue durée',
    benefit: '79 % coton doux respirant au prix juste dès 1 € la paire.',
    tip: 'Laver avant la première utilisation pour activer le gonflant du coton.',
  },
} as const

const contextualAccessories = [
  {
    id: 'acc-overgrip-artengo',
    name: 'Lot de 3 surgrips absorbants Comfort',
    brand: 'ARTENGO',
    price: 5.99,
    reason: 'Parfait avec vos chaussettes de raquette',
    tag: 'Essentiel terrain',
    icon: '🎾',
  },
  {
    id: 'acc-balles-tennis',
    name: 'Tube de 4 balles pression TB160',
    brand: 'ARTENGO',
    price: 5.5,
    reason: 'Idéal pour débuter le tennis en confiance',
    tag: 'Best-seller',
    icon: '🟡',
  },
  {
    id: 'acc-semelles-sport',
    name: 'Semelles amortissantes antichocs',
    brand: 'APT0NIA',
    price: 12.99,
    reason: 'Double le confort sous la plante du pied',
    tag: 'Confort +',
    icon: '👟',
  },
]

const compColors = ['#3643ba', '#0ea5e9', '#64748b', '#10b981']

function formatPrice(price: number, currency = 'EUR') {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(price)
}

function activeImage() {
  const url = props.product.images[activeImageIndex.value] ?? props.product.image
  return url && !brokenImages.has(url) ? url : undefined
}

function addMainToCart() {
  emit('addToCart', {
    id: `${props.product.id}-${selectedSize.value}-${packCount.value}`,
    name: props.product.name,
    brand: props.product.brand,
    price: unitPackPrice.value,
    quantity: packCount.value,
    meta: `Taille ${selectedSize.value} · ${totalPairs.value} paires`,
    image: activeImage(),
  })
  addedFeedback.value = true
  setTimeout(() => (addedFeedback.value = false), 1500)
}
</script>

<template>
  <div class="everyday-view">
    <div class="top-bar">
      <button class="back-btn" type="button" @click="emit('back')">← Retour au catalogue</button>
      <div class="mode-pill everyday">
        <span class="pulse-dot" />
        Interface Essentiel Quotidien · Choix rapide & lots
      </div>
    </div>

    <!-- Section principale compacte & frictionless -->
    <div class="hero-card">
      <div class="gallery-col">
        <div class="main-photo">
          <img
            v-if="activeImage()"
            :src="activeImage()"
            :alt="product.name"
            @error="brokenImages.add(activeImage()!)"
          />
          <div v-else class="photo-fallback">🧦 Aperçu indisponible</div>
          <span class="pack-badge">Lot de {{ pairsPerPack }} paires</span>
        </div>

        <div v-if="product.images.length > 1" class="thumbs">
          <button
            v-for="(img, idx) in product.images.slice(0, 6)"
            :key="img"
            type="button"
            class="thumb"
            :class="{ active: idx === activeImageIndex }"
            @click="activeImageIndex = idx"
          >
            <img v-if="!brokenImages.has(img)" :src="img" :alt="`Vue ${idx + 1}`" @error="brokenImages.add(img)" />
          </button>
        </div>
      </div>

      <div class="buy-col">
        <div class="brand-row">
          <span class="brand-tag">{{ product.brand }}</span>
          <span v-if="product.rating" class="rating-tag">
            ★ {{ product.rating.toFixed(1) }}
            <small v-if="product.reviewCount">({{ product.reviewCount.toLocaleString('fr-FR') }} avis)</small>
          </span>
        </div>

        <h2 class="title">{{ product.name }}</h2>
        <p class="catchline">{{ product.catchline || product.description }}</p>

        <!-- Sélecteur de coloris en direct (variantes du même supermodel) -->
        <div v-if="product.siblingVariants.length > 1" class="block">
          <div class="block-head">
            <span>Coloris : <strong>{{ product.colorLabel }}</strong></span>
          </div>
          <div class="color-swatches">
            <button
              v-for="v in product.siblingVariants"
              :key="v.id"
              type="button"
              class="swatch-btn"
              :class="{ active: v.id === product.id }"
              @click="emit('selectVariant', v.id)"
            >
              <span class="swatch-circle" :style="{ background: v.colorHex || '#ddd' }" />
              <span class="swatch-label">{{ v.colorLabel }}</span>
              <span class="swatch-price">{{ formatPrice(v.price) }}</span>
            </button>
          </div>
        </div>

        <!-- Choix de lots intelligent (Niveau 1 : quotidien) -->
        <div class="block">
          <div class="block-head">
            <span>Choix du lot</span>
            <span class="unit-hint">{{ formatPrice(pricePerPair) }} / paire</span>
          </div>
          <div class="pack-grid">
            <button
              v-for="n in [1, 2, 3]"
              :key="n"
              type="button"
              class="pack-option"
              :class="{ active: packCount === n }"
              @click="packCount = n"
            >
              <strong>{{ n }} lot{{ n > 1 ? 's' : '' }}</strong>
              <span>{{ n * pairsPerPack }} paires</span>
              <span class="pack-price">{{ formatPrice(unitPackPrice * n) }}</span>
            </button>
          </div>
        </div>

        <!-- Tailles + Guide des tailles intelligent (Niveau 2) -->
        <div class="block">
          <div class="block-head">
            <span>Pointure</span>
            <span class="stock-indicator" :class="currentSku?.inStock ? 'in' : 'out'">
              {{ currentSku?.inStock ? '● En stock en ligne' : '● Rupture sur ce coloris' }}
            </span>
          </div>

          <div class="size-pills">
            <button
              v-for="sku in product.sizes"
              :key="sku.size"
              type="button"
              class="size-btn"
              :class="{ active: selectedSize === sku.size, out: !sku.inStock }"
              @click="selectedSize = sku.size"
            >
              {{ sku.size }}
            </button>
          </div>

          <div class="smart-size-bar">
            <div class="smart-size-top">
              <label for="decathlon-shoe-size">📏 Guide malin — Votre pointure EU : <strong>{{ shoeSizeInput }}</strong></label>
              <button v-if="recommendedSize" type="button" class="apply-size-btn" @click="applySmartSize">
                Sélectionner {{ recommendedSize.size }}
              </button>
            </div>
            <input id="decathlon-shoe-size" v-model.number="shoeSizeInput" type="range" min="35" max="46" step="1" />
            <div class="slider-scale">
              <span>35</span><span>38</span><span>42</span><span>46</span>
            </div>
          </div>
        </div>

        <!-- CTA Achat rapide -->
        <div class="cta-box">
          <div class="cta-price">
            <span class="big-price">{{ formatPrice(totalPrice, product.currency) }}</span>
            <small>pour {{ totalPairs }} paires ({{ formatPrice(pricePerPair) }}/paire)</small>
          </div>
          <button
            type="button"
            class="add-btn"
            :disabled="!currentSku?.inStock"
            @click="addMainToCart"
          >
            {{ addedFeedback ? '✓ Ajouté au panier !' : currentSku?.inStock ? 'Ajouter au panier' : 'Choisir un autre coloris' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Niveau 1 + 2 : Schéma interactif de résistance + Composition + Terrain -->
    <div class="panels-grid">
      <!-- Anatomie de résistance & confort (interactive) -->
      <section class="panel-card">
        <div class="panel-head">
          <h3>🛡️ Résistance & Confort en bouclette</h3>
          <span class="mini-pill">Cliquez sur une zone</span>
        </div>

        <div class="sock-explorer">
          <svg viewBox="0 0 180 210" class="sock-svg" aria-label="Schéma des zones renforcées">
            <!-- Forme de la chaussette haute -->
            <path
              d="M66 16 L112 16 L114 114 C115 130 124 140 144 150 C162 158 168 175 156 188 C144 200 116 196 90 188 C68 182 54 170 54 148 L56 16 Z"
              fill="#eef2fa"
              stroke="#3643ba"
              stroke-width="3"
            />
            <!-- Côte tige haute -->
            <line x1="64" y1="34" x2="112" y2="34" stroke="#94a3b8" stroke-width="2" stroke-dasharray="4 3" />
            <line x1="64" y1="48" x2="112" y2="48" stroke="#94a3b8" stroke-width="2" stroke-dasharray="4 3" />

            <!-- Zone Tige / Maintien -->
            <g class="hotspot" :class="{ active: activeSockZone === 'cuff' }" @click="activeSockZone = 'cuff'">
              <circle cx="88" cy="64" r="14" />
              <text x="88" y="68" text-anchor="middle">1</text>
            </g>
            <!-- Zone Talon -->
            <g class="hotspot" :class="{ active: activeSockZone === 'heel' }" @click="activeSockZone = 'heel'">
              <circle cx="67" cy="156" r="14" />
              <text x="67" y="160" text-anchor="middle">2</text>
            </g>
            <!-- Zone Plante -->
            <g class="hotspot" :class="{ active: activeSockZone === 'sole' }" @click="activeSockZone = 'sole'">
              <circle cx="106" cy="176" r="14" />
              <text x="106" y="180" text-anchor="middle">3</text>
            </g>
            <!-- Zone Pointe -->
            <g class="hotspot" :class="{ active: activeSockZone === 'toe' }" @click="activeSockZone = 'toe'">
              <circle cx="148" cy="174" r="14" />
              <text x="148" y="178" text-anchor="middle">4</text>
            </g>
          </svg>

          <div class="zone-detail">
            <span class="zone-badge">{{ sockZones[activeSockZone].badge }}</span>
            <h4>{{ sockZones[activeSockZone].title }}</h4>
            <p>{{ sockZones[activeSockZone].text }}</p>

            <!-- Barres de composition textile réelles -->
            <div v-if="product.compositionItems.length" class="comp-box">
              <div class="comp-label">Composition réelle</div>
              <div class="comp-bar">
                <div
                  v-for="(item, i) in product.compositionItems"
                  :key="item.material"
                  class="comp-seg"
                  :style="{ width: item.percent + '%', background: compColors[i % compColors.length] }"
                  :title="`${item.material} : ${item.percent}%`"
                />
              </div>
              <div class="comp-legend">
                <span v-for="(item, i) in product.compositionItems" :key="item.material">
                  <i :style="{ background: compColors[i % compColors.length] }" />
                  {{ item.percent }}% {{ item.material }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Mise en situation terrain + Impact CO2e / Durabilité -->
      <section class="panel-card">
        <div class="panel-head">
          <h3>🎾 Mise en situation terrain</h3>
          <span class="mini-pill">Multi-raquettes</span>
        </div>

        <div class="court-tabs">
          <button
            v-for="(sc, key) in courtScenarios"
            :key="key"
            type="button"
            class="court-tab"
            :class="{ active: activeCourt === key }"
            @click="activeCourt = key"
          >
            {{ sc.icon }} {{ sc.label }}
          </button>
        </div>

        <div class="court-box">
          <div class="court-row">
            <strong>Contrainte terrain :</strong> {{ courtScenarios[activeCourt].stress }}
          </div>
          <div class="court-row">
            <strong>Réponse produit :</strong> {{ courtScenarios[activeCourt].benefit }}
          </div>
          <div class="court-tip">💡 {{ courtScenarios[activeCourt].tip }}</div>
        </div>

        <!-- Durabilité, Empreinte Carbone & Seconde Vie textile -->
        <div class="eco-card">
          <div class="eco-header">
            <span>🌱 Impact Carbone & Durabilité</span>
            <strong v-if="product.climateImpactKgCO2e">{{ product.climateImpactKgCO2e }} kg CO₂e / lot</strong>
          </div>
          <p class="eco-sub">
            Tests labo validés : abrasion, UV et lavages répétés.
            <span v-if="product.careInstructions.length"> Entretien : {{ product.careInstructions.join(' ') }}</span>
          </p>
          <div class="eco-pills">
            <span>♻️ Collecte recyclage textile en magasin</span>
            <span v-if="product.guaranteeYears">🛡️ Garantie {{ product.guaranteeYears }} an{{ product.guaranteeYears > 1 ? 's' : '' }}</span>
          </div>
        </div>
      </section>
    </div>

    <!-- Recommandation contextuelle d'accessoires -->
    <section class="panel-card accessories-section">
      <div class="panel-head">
        <h3>✨ Recommandés pour compléter votre sac de raquette</h3>
        <span class="mini-pill">Sélection contextuelle</span>
      </div>
      <div class="acc-grid">
        <div v-for="acc in contextualAccessories" :key="acc.id" class="acc-card">
          <div class="acc-icon">{{ acc.icon }}</div>
          <div class="acc-info">
            <span class="acc-brand">{{ acc.brand }} · {{ acc.tag }}</span>
            <strong>{{ acc.name }}</strong>
            <small>{{ acc.reason }}</small>
          </div>
          <div class="acc-action">
            <span class="acc-price">{{ formatPrice(acc.price) }}</span>
            <button
              type="button"
              class="acc-add"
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
.everyday-view {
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
  background: #eef2ff;
  color: #3643ba;
  font-weight: 700;
  font-size: 0.88rem;
  padding: 8px 15px;
  border-radius: 999px;
  cursor: pointer;
}
.back-btn:hover { background: #dfe6ff; }

.mode-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 0.8rem;
  font-weight: 700;
  padding: 6px 14px;
  border-radius: 999px;
  background: #e8f8f0;
  color: #0e7a48;
  border: 1px solid #bdecd4;
}
.pulse-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #10b981;
}

.hero-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  padding: 20px;
  display: grid;
  grid-template-columns: minmax(250px, 0.95fr) 1.2fr;
  gap: 24px;
}

.main-photo {
  position: relative;
  aspect-ratio: 4 / 3;
  background: #f8fafc;
  border-radius: 12px;
  border: 1px solid #edf2f7;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}
.main-photo img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.pack-badge {
  position: absolute;
  top: 10px;
  left: 10px;
  background: #3643ba;
  color: #fff;
  font-size: 0.76rem;
  font-weight: 800;
  padding: 4px 10px;
  border-radius: 999px;
}
.photo-fallback {
  color: #64748b;
  font-weight: 600;
}

.thumbs {
  display: flex;
  gap: 8px;
  margin-top: 10px;
  overflow-x: auto;
}
.thumb {
  width: 56px;
  height: 56px;
  border-radius: 8px;
  border: 2px solid #e2e8f0;
  background: #fff;
  padding: 3px;
  cursor: pointer;
  flex-shrink: 0;
}
.thumb.active { border-color: #3643ba; }
.thumb img { width: 100%; height: 100%; object-fit: contain; }

.brand-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
}
.brand-tag {
  background: #eef1ff;
  color: #3643ba;
  font-weight: 800;
  font-size: 0.76rem;
  padding: 4px 10px;
  border-radius: 6px;
}
.rating-tag {
  font-weight: 700;
  color: #d98200;
  font-size: 0.88rem;
}
.rating-tag small { color: #64748b; font-weight: 500; }

.title {
  margin: 0 0 6px;
  font-size: 1.38rem;
  color: #0f172a;
}
.catchline {
  margin: 0 0 14px;
  font-size: 0.9rem;
  color: #475569;
  line-height: 1.45;
}

.block {
  margin-bottom: 14px;
}
.block-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.84rem;
  color: #334155;
  margin-bottom: 7px;
  font-weight: 600;
}
.unit-hint {
  background: #fef9c3;
  color: #854d0e;
  padding: 2px 8px;
  border-radius: 6px;
  font-weight: 700;
  font-size: 0.78rem;
}

.color-swatches {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.swatch-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 1.5px solid #cbd5e1;
  background: #fff;
  border-radius: 10px;
  padding: 5px 10px;
  cursor: pointer;
  font-size: 0.8rem;
  color: #1e293b;
}
.swatch-btn.active {
  border-color: #3643ba;
  background: #eef2ff;
}
.swatch-circle {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 1px solid rgba(0, 0, 0, 0.25);
}
.swatch-price {
  font-weight: 800;
  color: #3643ba;
}

.pack-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}
.pack-option {
  border: 1.5px solid #cbd5e1;
  background: #f8fafc;
  border-radius: 10px;
  padding: 9px 10px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  cursor: pointer;
  color: #1e293b;
  transition: all 0.15s;
}
.pack-option strong { font-size: 0.9rem; }
.pack-option span { font-size: 0.76rem; color: #64748b; }
.pack-option .pack-price { font-weight: 800; color: #0f172a; font-size: 0.88rem; margin-top: 2px; }
.pack-option.active {
  border-color: #3643ba;
  background: #eef2ff;
  box-shadow: 0 0 0 2px rgba(54, 67, 186, 0.14);
}
.pack-option.active .pack-price { color: #3643ba; }

.stock-indicator { font-size: 0.78rem; font-weight: 700; }
.stock-indicator.in { color: #15803d; }
.stock-indicator.out { color: #dc2626; }

.size-pills {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 10px;
}
.size-btn {
  border: 1.5px solid #cbd5e1;
  background: #fff;
  border-radius: 8px;
  padding: 6px 14px;
  font-weight: 700;
  font-size: 0.86rem;
  cursor: pointer;
}
.size-btn.active {
  background: #3643ba;
  border-color: #3643ba;
  color: #fff;
}
.size-btn.out { opacity: 0.5; text-decoration: line-through; }

.smart-size-bar {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 10px 12px;
}
.smart-size-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  font-size: 0.82rem;
  margin-bottom: 6px;
}
.apply-size-btn {
  border: none;
  background: #3643ba;
  color: #fff;
  font-weight: 700;
  font-size: 0.76rem;
  padding: 4px 10px;
  border-radius: 999px;
  cursor: pointer;
}
.smart-size-bar input[type='range'] {
  width: 100%;
  accent-color: #3643ba;
}
.slider-scale {
  display: flex;
  justify-content: space-between;
  font-size: 0.72rem;
  color: #64748b;
}

.cta-box {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding-top: 12px;
  border-top: 1px solid #e2e8f0;
  flex-wrap: wrap;
}
.cta-price { display: flex; flex-direction: column; }
.big-price {
  background: #ffea28;
  color: #0f172a;
  font-weight: 900;
  font-size: 1.4rem;
  padding: 3px 12px;
  border-radius: 8px;
  align-self: flex-start;
}
.cta-price small { font-size: 0.78rem; color: #64748b; margin-top: 3px; }

.add-btn {
  border: none;
  background: #3643ba;
  color: #fff;
  font-weight: 800;
  font-size: 0.95rem;
  padding: 12px 24px;
  border-radius: 10px;
  cursor: pointer;
  transition: transform 0.15s, background 0.15s;
}
.add-btn:hover:not(:disabled) { background: #263196; transform: translateY(-1px); }
.add-btn:disabled { background: #94a3b8; cursor: not-allowed; }

/* Panels */
.panels-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 18px;
}

.panel-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  padding: 18px 20px;
}
.panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 14px;
}
.panel-head h3 {
  margin: 0;
  font-size: 1.02rem;
  color: #0f172a;
}
.mini-pill {
  font-size: 0.74rem;
  font-weight: 700;
  background: #f1f5f9;
  color: #475569;
  padding: 3px 9px;
  border-radius: 999px;
}

.sock-explorer {
  display: grid;
  grid-template-columns: 145px 1fr;
  gap: 16px;
  align-items: center;
}
.sock-svg { width: 100%; height: auto; }
.hotspot { cursor: pointer; }
.hotspot circle {
  fill: #ffffff;
  stroke: #3643ba;
  stroke-width: 2.5;
  transition: fill 0.15s;
}
.hotspot text {
  fill: #3643ba;
  font-size: 12px;
  font-weight: 800;
  pointer-events: none;
}
.hotspot.active circle { fill: #3643ba; }
.hotspot.active text { fill: #ffffff; }

.zone-badge {
  display: inline-block;
  font-size: 0.74rem;
  font-weight: 800;
  color: #3643ba;
  background: #eef2ff;
  padding: 3px 9px;
  border-radius: 6px;
  margin-bottom: 6px;
}
.zone-detail h4 { margin: 0 0 6px; font-size: 1rem; color: #0f172a; }
.zone-detail p { margin: 0 0 12px; font-size: 0.86rem; color: #475569; line-height: 1.45; }

.comp-label { font-size: 0.78rem; font-weight: 700; color: #334155; margin-bottom: 5px; }
.comp-bar {
  height: 10px;
  border-radius: 999px;
  overflow: hidden;
  display: flex;
  gap: 2px;
  margin-bottom: 7px;
}
.comp-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 0.76rem;
  color: #475569;
}
.comp-legend span { display: inline-flex; align-items: center; gap: 4px; }
.comp-legend i { width: 8px; height: 8px; border-radius: 50%; display: inline-block; }

.court-tabs {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  margin-bottom: 12px;
}
.court-tab {
  border: 1px solid #cbd5e1;
  background: #f8fafc;
  color: #334155;
  font-size: 0.78rem;
  font-weight: 700;
  padding: 5px 10px;
  border-radius: 999px;
  cursor: pointer;
}
.court-tab.active {
  background: #3643ba;
  border-color: #3643ba;
  color: #fff;
}

.court-box {
  background: #f8fafc;
  border-radius: 10px;
  padding: 12px 14px;
  font-size: 0.85rem;
  color: #334155;
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 12px;
}
.court-tip {
  background: #eff6ff;
  color: #1e40af;
  padding: 7px 10px;
  border-radius: 8px;
  font-weight: 600;
  font-size: 0.82rem;
}

.eco-card {
  background: #ecfdf5;
  border: 1px solid #bbf7d0;
  border-radius: 12px;
  padding: 12px 14px;
}
.eco-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.88rem;
  font-weight: 800;
  color: #166534;
  margin-bottom: 4px;
}
.eco-sub {
  margin: 0 0 8px;
  font-size: 0.8rem;
  color: #15803d;
  line-height: 1.4;
}
.eco-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  font-size: 0.76rem;
  font-weight: 700;
  color: #166534;
}
.eco-pills span {
  background: #ffffff;
  padding: 3px 8px;
  border-radius: 6px;
}

.acc-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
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
.acc-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.acc-brand { font-size: 0.7rem; font-weight: 800; color: #3643ba; }
.acc-info strong { font-size: 0.86rem; color: #0f172a; }
.acc-info small { font-size: 0.76rem; color: #64748b; }
.acc-action {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
}
.acc-price { font-weight: 800; font-size: 0.86rem; color: #0f172a; }
.acc-add {
  border: 1px solid #3643ba;
  background: #fff;
  color: #3643ba;
  font-weight: 700;
  font-size: 0.75rem;
  padding: 4px 10px;
  border-radius: 999px;
  cursor: pointer;
}
.acc-add:hover { background: #3643ba; color: #fff; }

@media (max-width: 820px) {
  .hero-card, .panels-grid { grid-template-columns: 1fr; }
}
</style>
