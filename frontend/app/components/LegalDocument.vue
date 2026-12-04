<script setup lang="ts">
import { legal } from '~/data/legal'

const props = defineProps<{ title: string; intro?: string }>()
useHead({ title: () => `${props.title} · ${legal.siteName}` })
</script>

<template>
  <div class="legal">
    <article class="sheet">
      <NuxtLink to="/" class="back">← Retour au musée</NuxtLink>
      <p class="kicker">{{ legal.siteName }}</p>
      <h1>{{ title }}</h1>
      <p v-if="intro" class="intro">{{ intro }}</p>
      <p class="updated">Dernière mise à jour : {{ legal.lastUpdate }}</p>
      <slot />
      <nav class="others" aria-label="Documents légaux">
        <NuxtLink to="/mentions-legales">Mentions légales</NuxtLink>
        <NuxtLink to="/politique-confidentialite">Politique de confidentialité</NuxtLink>
        <NuxtLink to="/stats">Statistiques publiques</NuxtLink>
        <a href="/conformite-portail-de-cookies.pdf" target="_blank" rel="noopener">Dossier de conformité (PDF)</a>
      </nav>
    </article>
  </div>
</template>

<style scoped>
.legal {
  min-height: 100vh; box-sizing: border-box; padding: 48px 20px 96px;
  background: radial-gradient(ellipse at 50% 0%, #2a2219 0%, transparent 60%), #0f0d0b;
  color: #ece4d4; font: 16px/1.7 system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
}
.sheet {
  max-width: 860px; margin: 0 auto; padding: 32px clamp(18px, 5vw, 48px) 40px;
  background: linear-gradient(#17130fef, #14110ef7); border-top: 2px solid #e9c86a; border-radius: 4px;
  box-shadow: 0 20px 60px #000a;
}
.back { color: #e9c86a; text-decoration: none; font-size: 0.95rem; }
.back:hover, .back:focus-visible { text-decoration: underline; }
.kicker { margin: 24px 0 0; text-transform: uppercase; letter-spacing: 0.18em; font-size: 0.75rem; color: #b9a98a; }
h1 { margin: 4px 0 8px; font: 600 2.1rem/1.2 Georgia, 'Times New Roman', serif; color: #f4dc8f; }
.intro { font-size: 1.05rem; color: #d9cfbd; }
.updated { margin: 0 0 24px; font-size: 0.85rem; color: #a89b84; }
.sheet :deep(h2) { margin: 36px 0 10px; padding-bottom: 6px; border-bottom: 1px solid #e9c86a55; font: 600 1.35rem/1.3 Georgia, serif; color: #f4dc8f; }
.sheet :deep(h3) { margin: 22px 0 6px; font-size: 1.05rem; color: #f1e3bf; }
.sheet :deep(a) { color: #f0cf72; }
.sheet :deep(a:focus-visible), .sheet :deep(button:focus-visible) { outline: 2px solid #f4dc8f; outline-offset: 2px; }
.sheet :deep(dl) { display: grid; grid-template-columns: minmax(140px, 220px) 1fr; gap: 6px 18px; margin: 8px 0; }
.sheet :deep(dt) { color: #b9a98a; }
.sheet :deep(dd) { margin: 0; }
.sheet :deep(.table-wrap) { overflow-x: auto; margin: 10px 0 16px; }
.sheet :deep(table) { width: 100%; border-collapse: collapse; font-size: 0.92rem; }
.sheet :deep(th), .sheet :deep(td) { padding: 8px 10px; border: 1px solid #3b3227; text-align: left; vertical-align: top; }
.sheet :deep(th) { background: #221c15; color: #f1e3bf; font-weight: 600; }
.sheet :deep(code) { padding: 1px 5px; border-radius: 3px; background: #2a2219; font-size: 0.88em; }
.sheet :deep(.note) { padding: 12px 16px; border-left: 3px solid #e9c86a; background: #e9c86a12; border-radius: 0 4px 4px 0; }
.others { display: flex; flex-wrap: wrap; gap: 8px 20px; margin-top: 40px; padding-top: 16px; border-top: 1px solid #3b3227; font-size: 0.92rem; }
@media (max-width: 560px) { .sheet :deep(dl) { grid-template-columns: 1fr; } .sheet :deep(dd) { margin-bottom: 8px; } }
</style>
