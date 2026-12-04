<script setup lang="ts">
import type { DecathlonCatalogResponse, DecathlonProduct } from '~~/shared/types/decathlon'
import type { CartAddPayload } from './DecathlonEverydayView.vue'

const emit = defineEmits<{ close: [] }>()

const { data, pending, error, refresh } = useFetch<DecathlonCatalogResponse>('/api/decathlon', {
  lazy: true,
})

const search = ref('')
const activeCategory = ref<string>('Tous')
const sortBy = ref<'default' | 'price-asc' | 'price-desc' | 'rating'>('default')
const selectedProduct = ref<DecathlonProduct | null>(null)
const brokenImages = reactive(new Set<string>())
const cartOpen = ref(false)
const cart = ref<CartAddPayload[]>([])

const categories = computed(() => ['Tous', ...(data.value?.categories ?? [])])

const technicalSample = computed(() => data.value?.products.find((p) => p.uiMode === 'technical'))
const everydaySample = computed(() => data.value?.products.find((p) => p.uiMode === 'everyday' && p.inStock) ?? data.value?.products.find((p) => p.uiMode === 'everyday'))

const filteredProducts = computed(() => {
  const list = data.value?.products ?? []
  const q = search.value.trim().toLowerCase()

  const filtered = list.filter((p) => {
    if (activeCategory.value !== 'Tous' && p.category !== activeCategory.value) return false
    if (!q) return true
    const haystack = [
      p.name,
      p.supermodelName,
      p.brand,
      p.category,
      p.subCategory ?? '',
      p.colorLabel ?? '',
      p.description,
      p.catchline ?? '',
      ...p.sports,
    ]
      .join(' ')
      .toLowerCase()
    return haystack.includes(q)
  })

  if (sortBy.value === 'price-asc') return [...filtered].sort((a, b) => a.price - b.price)
  if (sortBy.value === 'price-desc') return [...filtered].sort((a, b) => b.price - a.price)
  if (sortBy.value === 'rating') return [...filtered].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
  // Par défaut : met le produit technique en tête puis les essentiels
  return [...filtered].sort((a, b) => (a.uiMode === b.uiMode ? 0 : a.uiMode === 'technical' ? -1 : 1))
})

const cartCount = computed(() => cart.value.reduce((sum, i) => sum + i.quantity, 0))
const cartTotal = computed(() => cart.value.reduce((sum, i) => sum + i.price * i.quantity, 0))

const addressBarUrl = computed(() => {
  if (selectedProduct.value) {
    const slug = selectedProduct.value.name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
    const modeTag = selectedProduct.value.uiMode === 'technical' ? '?view=studio-technique' : '?view=essentiel'
    return `https://www.decathlon.fr/p/${slug}/${selectedProduct.value.supermodelId}${modeTag}`
  }
  if (activeCategory.value !== 'Tous') {
    return `https://www.decathlon.fr/catalogue/${activeCategory.value.toLowerCase()}`
  }
  return 'https://www.decathlon.fr/catalogue-sport'
})

function formatPrice(price: number, currency = 'EUR'): string {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency,
    minimumFractionDigits: Number.isInteger(price) ? 0 : 2,
  }).format(price)
}

function openProduct(p: DecathlonProduct) {
  selectedProduct.value = p
  cartOpen.value = false
}

function openProductById(id: string) {
  const found = data.value?.products.find((p) => p.id === id)
  if (found) selectedProduct.value = found
}

function addToCart(item: CartAddPayload) {
  const existing = cart.value.find((c) => c.id === item.id)
  if (existing) existing.quantity += item.quantity
  else cart.value.push({ ...item })
}

function removeFromCart(id: string) {
  cart.value = cart.value.filter((c) => c.id !== id)
}

function onImgError(url?: string) {
  if (url) brokenImages.add(url)
}

function cardImageUrl(p: DecathlonProduct): string | undefined {
  if (!p.image || brokenImages.has(p.image)) return undefined
  return p.image
}

function onKeyDown(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    e.stopPropagation()
    if (cartOpen.value) cartOpen.value = false
    else if (selectedProduct.value) selectedProduct.value = null
    else emit('close')
  }
}

onMounted(() => window.addEventListener('keydown', onKeyDown, true))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeyDown, true))
</script>

<template>
  <div class="browser-backdrop" role="dialog" aria-modal="true" aria-label="Catalogue Decathlon" @click.self="emit('close')">
    <div class="browser-window" @keydown.stop>
      <!-- Barre navigateur -->
      <div class="browser-chrome">
        <div class="window-dots" aria-hidden="true">
          <span class="dot red" />
          <span class="dot yellow" />
          <span class="dot green" />
        </div>

        <div class="nav-controls">
          <button
            class="icon-btn"
            type="button"
            :disabled="!selectedProduct"
            title="Retour au catalogue"
            @click="selectedProduct = null"
          >
            ←
          </button>
          <button class="icon-btn" type="button" title="Actualiser" @click="refresh()">↻</button>
        </div>

        <div class="address-bar">
          <span class="lock" aria-hidden="true">🔒</span>
          <span class="url">{{ addressBarUrl }}</span>
        </div>

        <button class="close-museum-btn" type="button" @click="emit('close')">
          ✕ Fermer / Revenir au musée
        </button>
      </div>

      <!-- Contenu du site Decathlon -->
      <div class="browser-viewport">
        <!-- En-tête Decathlon -->
        <header class="shop-header">
          <div class="shop-header-inner">
            <button class="brand-logo" type="button" @click="selectedProduct = null; activeCategory = 'Tous'; search = ''">
              <span class="brand-mark">DECATHLON</span>
              <span class="brand-sub">Expérience Adaptative</span>
            </button>

            <div class="search-wrap">
              <span class="search-icon" aria-hidden="true">🔍</span>
              <input
                v-model="search"
                type="search"
                placeholder="Rechercher un vélo gravel, des chaussettes, une marque…"
                aria-label="Rechercher un article"
                @input="selectedProduct = null"
              />
              <button v-if="search" class="clear-search" type="button" aria-label="Effacer" @click="search = ''">×</button>
            </div>

            <button class="cart-btn" type="button" @click="cartOpen = !cartOpen">
              🛒 Panier
              <span v-if="cartCount" class="cart-count">{{ cartCount }}</span>
            </button>
          </div>

          <nav class="category-bar" aria-label="Catégories">
            <div class="category-pills">
              <button
                v-for="cat in categories"
                :key="cat"
                type="button"
                class="cat-pill"
                :class="{ active: activeCategory === cat && !selectedProduct }"
                @click="activeCategory = cat; selectedProduct = null"
              >
                {{ cat }}
              </button>
            </div>

            <div class="bar-right">
              <label v-if="!selectedProduct" class="sort-box">
                <span>Trier :</span>
                <select v-model="sortBy">
                  <option value="default">Recommandés</option>
                  <option value="price-asc">Prix croissant</option>
                  <option value="price-desc">Prix décroissant</option>
                  <option value="rating">Mieux notés</option>
                </select>
              </label>
              <div v-else class="active-mode-hint">
                Géométrie variable :
                <strong>{{ selectedProduct.uiMode === 'technical' ? 'Studio Technique' : 'Essentiel Quotidien' }}</strong>
              </div>
            </div>
          </nav>
        </header>

        <main class="shop-main">
          <!-- État chargement -->
          <div v-if="pending" class="state-box">
            <div class="spinner" />
            <p>Chargement du catalogue Decathlon…</p>
          </div>

          <!-- État erreur -->
          <div v-else-if="error" class="state-box">
            <p class="error-title">Impossible de charger les articles.</p>
            <button class="primary-btn" type="button" @click="refresh()">Réessayer</button>
          </div>

          <!-- NIVEAU 1 & 2 : Interface à Géométrie Variable selon la nature réelle du produit -->
          <DecathlonTechnicalView
            v-else-if="selectedProduct && selectedProduct.uiMode === 'technical'"
            :product="selectedProduct"
            @back="selectedProduct = null"
            @add-to-cart="addToCart"
          />

          <DecathlonEverydayView
            v-else-if="selectedProduct"
            :product="selectedProduct"
            @back="selectedProduct = null"
            @select-variant="openProductById"
            @add-to-cart="addToCart"
          />

          <!-- Grille catalogue -->
          <section v-else>
            <div class="hero-strip">
              <div class="hero-copy">
                <span class="hero-kicker">INTERFACE À GÉOMÉTRIE VARIABLE · DECATHLON</span>
                <h2>Chaque sport mérite son interface sur-mesure</h2>
                <p>
                  L'expérience s'adapte dynamiquement aux données produits : parcours express & lots pour les essentiels du quotidien,
                  studio géométrie, atelier & terrain pour les équipements techniques.
                </p>
              </div>
              <div class="hero-quick-demos">
                <button
                  v-if="technicalSample"
                  type="button"
                  class="demo-chip tech"
                  @click="openProduct(technicalSample)"
                >
                  ⚙️ Explorer le Vélo Gravel <span>(Mode Technique)</span>
                </button>
                <button
                  v-if="everydaySample"
                  type="button"
                  class="demo-chip daily"
                  @click="openProduct(everydaySample)"
                >
                  ⚡ Explorer les Chaussettes RS 100 <span>(Mode Quotidien)</span>
                </button>
              </div>
            </div>

            <div v-if="!filteredProducts.length" class="state-box">
              <p>Aucun article ne correspond à « {{ search }} ».</p>
              <button class="primary-btn" type="button" @click="search = ''; activeCategory = 'Tous'">
                Réinitialiser les filtres
              </button>
            </div>

            <div v-else class="product-grid">
              <article
                v-for="product in filteredProducts"
                :key="product.id"
                class="product-card"
                :class="product.uiMode"
                tabindex="0"
                @click="openProduct(product)"
                @keydown.enter.prevent="openProduct(product)"
              >
                <div class="card-media">
                  <img
                    v-if="cardImageUrl(product)"
                    :src="cardImageUrl(product)"
                    :alt="product.name"
                    loading="lazy"
                    @error="onImgError(product.image)"
                  />
                  <div v-else class="img-fallback">
                    <span class="fallback-icon">🏅</span>
                    <span>Image indisponible</span>
                  </div>

                  <span v-if="product.discountRate" class="discount-tag">
                    -{{ product.discountRate }}%
                  </span>

                  <span class="mode-badge" :class="product.uiMode">
                    {{ product.uiMode === 'technical' ? '⚙️ Studio Technique' : '⚡ Essentiel Quotidien' }}
                  </span>
                </div>

                <div class="card-body">
                  <div class="card-top-row">
                    <span class="card-brand">{{ product.brand }}</span>
                    <span v-if="product.rating" class="card-rating">
                      ★ {{ product.rating.toFixed(1) }}
                      <small v-if="product.reviewCount">({{ product.reviewCount.toLocaleString('fr-FR') }})</small>
                    </span>
                  </div>

                  <h3 class="card-title">{{ product.name }}</h3>

                  <p class="card-desc">
                    {{ product.catchline || product.description }}
                  </p>

                  <!-- Méta adaptatives selon le profil produit -->
                  <div class="card-tags">
                    <template v-if="product.uiMode === 'technical'">
                      <span class="mini-tag tech-pill">🔧 {{ product.totalStoreAvailability }} ateliers</span>
                      <span class="mini-tag tech-pill">📏 Guide morpho</span>
                      <span class="mini-tag tech-pill">♻️ Seconde Vie</span>
                    </template>
                    <template v-else>
                      <span v-if="product.packSize" class="mini-tag">📦 Lot de {{ product.packSize }} paires</span>
                      <span v-if="product.colorLabel" class="mini-tag">
                        <span class="swatch-sm" :style="{ background: product.colorHex || '#ddd' }" />
                        {{ product.colorLabel }}
                      </span>
                      <span v-if="product.climateImpactKgCO2e" class="mini-tag eco-pill">
                        🌱 {{ product.climateImpactKgCO2e }} kg CO₂e
                      </span>
                    </template>
                  </div>

                  <div class="card-footer">
                    <div class="price-group">
                      <span class="price-pill">{{ formatPrice(product.price, product.currency) }}</span>
                      <span v-if="product.previousPrice" class="price-strike">
                        {{ formatPrice(product.previousPrice, product.currency) }}
                      </span>
                    </div>
                    <span class="cta-link">
                      {{ product.uiMode === 'technical' ? 'Configurer →' : 'Choisir le lot →' }}
                    </span>
                  </div>
                </div>
              </article>
            </div>
          </section>
        </main>

        <!-- Tiroir Panier interactif -->
        <Transition name="drawer">
          <aside v-if="cartOpen" class="cart-drawer" aria-label="Panier">
            <div class="cart-head">
              <h3>🛒 Mon panier ({{ cartCount }})</h3>
              <button type="button" class="icon-btn" @click="cartOpen = false">×</button>
            </div>

            <div v-if="!cart.length" class="cart-empty">
              <p>Votre panier est vide.</p>
              <small>Testez l'ajout d'un vélo Gravel, d'un lot de chaussettes ou d'accessoires recommandés !</small>
            </div>

            <div v-else class="cart-items">
              <div v-for="item in cart" :key="item.id" class="cart-item">
                <div class="cart-item-info">
                  <span class="cart-brand">{{ item.brand }}</span>
                  <strong>{{ item.name }}</strong>
                  <small>{{ item.meta }} · Qté {{ item.quantity }}</small>
                </div>
                <div class="cart-item-right">
                  <strong>{{ formatPrice(item.price * item.quantity) }}</strong>
                  <button type="button" class="remove-link" @click="removeFromCart(item.id)">Retirer</button>
                </div>
              </div>
            </div>

            <div v-if="cart.length" class="cart-foot">
              <div class="cart-total-row">
                <span>Total estimé</span>
                <strong>{{ formatPrice(cartTotal) }}</strong>
              </div>
              <button type="button" class="primary-btn full" @click="cart = []; cartOpen = false">
                Vider le panier de démonstration
              </button>
            </div>
          </aside>
        </Transition>
      </div>
    </div>
  </div>
</template>

<style scoped>
.browser-backdrop {
  position: fixed;
  inset: 0;
  z-index: 50;
  background: rgba(11, 18, 34, 0.74);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: clamp(8px, 2vw, 24px);
  box-sizing: border-box;
  font-family: system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
  color: #162032;
}

.browser-window {
  width: min(1240px, 100%);
  height: min(880px, 100%);
  background: #ffffff;
  border-radius: 16px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  box-shadow: 0 28px 80px rgba(0, 0, 0, 0.52), 0 0 0 1px rgba(255, 255, 255, 0.14);
}

/* Barre navigateur */
.browser-chrome {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 14px;
  background: #eef2f7;
  border-bottom: 1px solid #d5dde8;
  flex-shrink: 0;
}

.window-dots { display: flex; gap: 7px; margin-right: 4px; }
.dot { width: 11px; height: 11px; border-radius: 50%; }
.dot.red { background: #ff5f57; }
.dot.yellow { background: #febc2e; }
.dot.green { background: #28c840; }

.nav-controls { display: flex; gap: 6px; }
.icon-btn {
  width: 30px;
  height: 30px;
  border-radius: 8px;
  border: 1px solid #cdd6e2;
  background: #fff;
  color: #2c384a;
  font-size: 1rem;
  cursor: pointer;
  display: grid;
  place-items: center;
  padding: 0;
}
.icon-btn:hover:not(:disabled) { background: #e6ecf5; }
.icon-btn:disabled { opacity: 0.4; cursor: default; }

.address-bar {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  background: #ffffff;
  border: 1px solid #cfd8e4;
  border-radius: 999px;
  padding: 6px 14px;
  font-size: 0.84rem;
  color: #3a4a63;
}
.address-bar .lock { font-size: 0.8rem; flex-shrink: 0; }
.address-bar .url {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
}

.close-museum-btn {
  flex-shrink: 0;
  border: none;
  border-radius: 999px;
  background: #3643ba;
  color: #ffffff;
  font-weight: 700;
  font-size: 0.88rem;
  padding: 8px 16px;
  cursor: pointer;
  transition: background 0.15s ease, transform 0.15s ease;
  box-shadow: 0 2px 8px rgba(54, 67, 186, 0.3);
}
.close-museum-btn:hover { background: #283399; transform: translateY(-1px); }

/* Viewport interne */
.browser-viewport {
  position: relative;
  flex: 1;
  overflow-y: auto;
  background: #f3f6fb;
  display: flex;
  flex-direction: column;
}

/* Header e-commerce */
.shop-header {
  position: sticky;
  top: 0;
  z-index: 6;
  background: #ffffff;
  border-bottom: 1px solid #e4e9f2;
  box-shadow: 0 2px 10px rgba(17, 30, 56, 0.04);
}
.shop-header-inner {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 12px 24px 8px;
  flex-wrap: wrap;
}
.brand-logo {
  border: none;
  background: transparent;
  padding: 0;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 10px;
}
.brand-mark {
  display: inline-block;
  background: #3643ba;
  color: #ffffff;
  font-weight: 900;
  font-style: italic;
  letter-spacing: 0.06em;
  font-size: 1.08rem;
  padding: 6px 13px;
  border-radius: 4px;
}
.brand-sub { font-size: 0.84rem; font-weight: 700; color: #5b6880; }

.search-wrap {
  flex: 1;
  min-width: 220px;
  display: flex;
  align-items: center;
  background: #f1f4f9;
  border: 1.5px solid transparent;
  border-radius: 999px;
  padding: 3px 14px;
  transition: border-color 0.15s, background 0.15s;
}
.search-wrap:focus-within { background: #ffffff; border-color: #3643ba; }
.search-icon { margin-right: 8px; font-size: 0.9rem; opacity: 0.65; }
.search-wrap input {
  flex: 1;
  border: none;
  background: transparent;
  outline: none;
  font: inherit;
  font-size: 0.92rem;
  padding: 6px 0;
  color: #162032;
}
.clear-search {
  border: none;
  background: transparent;
  font-size: 1.2rem;
  color: #6b768b;
  cursor: pointer;
}

.cart-btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  border: 1.5px solid #d5dceb;
  background: #ffffff;
  color: #162032;
  font-weight: 700;
  font-size: 0.86rem;
  padding: 7px 14px;
  border-radius: 999px;
  cursor: pointer;
}
.cart-btn:hover { border-color: #3643ba; color: #3643ba; }
.cart-count {
  background: #3643ba;
  color: #fff;
  font-size: 0.75rem;
  font-weight: 800;
  padding: 1px 7px;
  border-radius: 999px;
}

.category-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 6px 24px 10px;
  flex-wrap: wrap;
}
.category-pills { display: flex; gap: 8px; flex-wrap: wrap; }
.cat-pill {
  border: 1px solid #d5dceb;
  background: #ffffff;
  color: #2f3c53;
  border-radius: 999px;
  padding: 5px 14px;
  font-size: 0.84rem;
  font-weight: 600;
  cursor: pointer;
}
.cat-pill:hover { border-color: #3643ba; color: #3643ba; }
.cat-pill.active { background: #3643ba; border-color: #3643ba; color: #ffffff; }

.sort-box { display: flex; align-items: center; gap: 8px; font-size: 0.84rem; color: #4f5e76; }
.sort-box select {
  border: 1px solid #d5dceb;
  border-radius: 8px;
  background: #ffffff;
  padding: 4px 10px;
  font: inherit;
  color: #162032;
  cursor: pointer;
}
.active-mode-hint { font-size: 0.8rem; color: #475569; }
.active-mode-hint strong { color: #3643ba; }

/* Main */
.shop-main {
  padding: 18px 24px 32px;
  flex: 1;
}

.hero-strip {
  background: linear-gradient(125deg, #1e293b 0%, #3643ba 60%, #0082c3 100%);
  color: #ffffff;
  border-radius: 16px;
  padding: 20px 24px;
  margin-bottom: 22px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  flex-wrap: wrap;
}
.hero-copy { max-width: 620px; }
.hero-kicker {
  display: inline-block;
  font-size: 0.72rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  background: rgba(255, 255, 255, 0.16);
  padding: 4px 10px;
  border-radius: 999px;
  margin-bottom: 8px;
}
.hero-strip h2 { margin: 0 0 6px; font-size: 1.38rem; }
.hero-strip p { margin: 0; opacity: 0.9; font-size: 0.88rem; line-height: 1.45; }

.hero-quick-demos {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.demo-chip {
  border: 1px solid rgba(255, 255, 255, 0.28);
  border-radius: 10px;
  padding: 9px 14px;
  font-size: 0.82rem;
  font-weight: 800;
  cursor: pointer;
  text-align: left;
  transition: transform 0.15s, background 0.15s;
}
.demo-chip span { font-weight: 500; opacity: 0.85; }
.demo-chip.tech { background: #0f172a; color: #7dd3fc; }
.demo-chip.tech:hover { background: #1e293b; transform: translateY(-1px); }
.demo-chip.daily { background: #ffffff; color: #162032; }
.demo-chip.daily:hover { background: #f8fafc; transform: translateY(-1px); }

/* Grille produits */
.product-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(265px, 1fr));
  gap: 18px;
}

.product-card {
  background: #ffffff;
  border: 1px solid #e3e8f0;
  border-radius: 15px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  cursor: pointer;
  transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;
}
.product-card.technical {
  border-color: #c7d2fe;
  box-shadow: 0 6px 20px rgba(54, 67, 186, 0.08);
}
.product-card:hover,
.product-card:focus-visible {
  transform: translateY(-3px);
  border-color: #3643ba;
  box-shadow: 0 12px 28px rgba(32, 52, 110, 0.14);
  outline: none;
}

.card-media {
  position: relative;
  aspect-ratio: 4 / 3;
  background: #f8f9fc;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 14px;
  overflow: hidden;
}
.card-media img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  transition: transform 0.25s ease;
}
.product-card:hover .card-media img { transform: scale(1.04); }

.img-fallback {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: #6a7891;
  font-size: 0.85rem;
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, #eef2fa, #e3eaf7);
  border-radius: 10px;
}
.fallback-icon { font-size: 2rem; }

.discount-tag {
  position: absolute;
  top: 10px;
  left: 10px;
  background: #e21a2c;
  color: #ffffff;
  font-weight: 800;
  font-size: 0.78rem;
  padding: 4px 8px;
  border-radius: 6px;
}

.mode-badge {
  position: absolute;
  bottom: 10px;
  right: 10px;
  font-size: 0.7rem;
  font-weight: 800;
  padding: 4px 9px;
  border-radius: 999px;
}
.mode-badge.technical { background: #0f172a; color: #7dd3fc; }
.mode-badge.everyday { background: #ecfdf5; color: #0e7a48; border: 1px solid #bbf7d0; }

.card-body {
  padding: 14px 16px 16px;
  display: flex;
  flex-direction: column;
  flex: 1;
  gap: 8px;
}
.card-top-row { display: flex; align-items: center; justify-content: space-between; font-size: 0.78rem; }
.card-brand { font-weight: 800; letter-spacing: 0.04em; color: #3643ba; }
.card-rating { font-weight: 700; color: #d98200; }
.card-rating small { color: #64748b; font-weight: 500; }

.card-title { margin: 0; font-size: 1rem; line-height: 1.3; color: #111b2e; }
.card-desc {
  margin: 0;
  font-size: 0.83rem;
  color: #55647c;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.card-tags { display: flex; gap: 6px; flex-wrap: wrap; }
.mini-tag {
  font-size: 0.72rem;
  font-weight: 700;
  color: #46556e;
  background: #f0f3f9;
  padding: 3px 8px;
  border-radius: 6px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.mini-tag.tech-pill { background: #eef2ff; color: #3643ba; }
.mini-tag.eco-pill { background: #ecfdf5; color: #15803d; }

.swatch-sm {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  border: 1px solid rgba(0, 0, 0, 0.2);
}

.card-footer {
  margin-top: auto;
  padding-top: 10px;
  border-top: 1px solid #eef2f7;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.price-group { display: flex; align-items: baseline; gap: 7px; }
.price-pill {
  background: #ffea28;
  color: #111b2e;
  font-weight: 900;
  font-size: 1.02rem;
  padding: 3px 9px;
  border-radius: 6px;
}
.price-strike { font-size: 0.82rem; color: #8492a9; text-decoration: line-through; }
.cta-link { font-size: 0.82rem; font-weight: 800; color: #3643ba; }

/* Panier Drawer */
.cart-drawer {
  position: fixed;
  top: 72px;
  right: 32px;
  width: min(360px, calc(100vw - 32px));
  max-height: calc(100vh - 110px);
  background: #ffffff;
  border: 1px solid #d5dde8;
  border-radius: 16px;
  box-shadow: 0 24px 60px rgba(15, 23, 42, 0.28);
  z-index: 20;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.cart-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px;
  border-bottom: 1px solid #e2e8f0;
}
.cart-head h3 { margin: 0; font-size: 1rem; }
.cart-empty { padding: 24px 18px; text-align: center; color: #64748b; }
.cart-empty p { margin: 0 0 6px; font-weight: 700; color: #334155; }
.cart-items { padding: 12px 16px; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; }
.cart-item {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  padding-bottom: 10px;
  border-bottom: 1px solid #f1f5f9;
}
.cart-item-info { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.cart-brand { font-size: 0.68rem; font-weight: 800; color: #3643ba; }
.cart-item-info strong { font-size: 0.84rem; color: #0f172a; }
.cart-item-info small { font-size: 0.74rem; color: #64748b; }
.cart-item-right { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; flex-shrink: 0; }
.remove-link { border: none; background: transparent; color: #dc2626; font-size: 0.74rem; font-weight: 700; cursor: pointer; padding: 0; }
.cart-foot { padding: 14px 16px; background: #f8fafc; border-top: 1px solid #e2e8f0; }
.cart-total-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; font-size: 0.96rem; }

/* États */
.state-box { text-align: center; padding: 48px 16px; color: #4f5e76; }
.spinner {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  border: 3px solid #dce2ef;
  border-top-color: #3643ba;
  margin: 0 auto 12px;
  animation: spin 0.8s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }

.primary-btn {
  border: none;
  border-radius: 999px;
  background: #3643ba;
  color: #fff;
  font-weight: 700;
  padding: 9px 18px;
  cursor: pointer;
}
.primary-btn.full { width: 100%; }

.drawer-enter-active, .drawer-leave-active { transition: opacity 0.2s ease, transform 0.2s ease; }
.drawer-enter-from, .drawer-leave-to { opacity: 0; transform: translateY(-8px); }

@media (max-width: 760px) {
  .window-dots, .nav-controls, .brand-sub { display: none; }
  .browser-chrome { gap: 8px; }
  .close-museum-btn { padding: 7px 12px; font-size: 0.8rem; }
}
</style>
