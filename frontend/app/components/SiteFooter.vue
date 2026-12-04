<script setup lang="ts">
// Pied de page global : liens légaux + boutons de partage.
// Les boutons de partage sont de simples liens hypertextes : aucun script, aucune image ni iframe
// des réseaux sociaux n'est chargé. Le réseau n'est contacté que si le visiteur clique.
import { museumName } from '~/data/rooms'

const route = useRoute()
const origin = useRequestURL().origin
const shareUrl = computed(() => `${origin}${route.path}`)
const text = `Visitez le ${museumName}, un musée numérique en 3D !`

const networks = computed(() => {
  const u = encodeURIComponent(shareUrl.value)
  const t = encodeURIComponent(text)
  return [
    { name: 'Bluesky', href: `https://bsky.app/intent/compose?text=${t}%20${u}` },
    { name: 'LinkedIn', href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}` },
    { name: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${u}` },
    { name: 'X', href: `https://x.com/intent/post?text=${t}&url=${u}` },
    { name: 'WhatsApp', href: `https://wa.me/?text=${t}%20${u}` },
    { name: 'E-mail', href: `mailto:?subject=${t}&body=${u}` },
  ]
})

const canNativeShare = ref(false)
onMounted(() => { canNativeShare.value = typeof navigator.share === 'function' })
const nativeShare = () => navigator.share({ title: museumName, text, url: shareUrl.value }).catch(() => {})
</script>

<template>
  <footer class="site-footer">
    <nav aria-label="Informations légales">
      <NuxtLink to="/mentions-legales">Mentions légales</NuxtLink>
      <NuxtLink to="/politique-confidentialite">Confidentialité</NuxtLink>
      <NuxtLink to="/stats">Statistiques</NuxtLink>
    </nav>
    <details class="share">
      <summary>Partager</summary>
      <div class="menu" role="group" aria-label="Partager cette page">
        <p class="hint">Simples liens : aucun traceur n'est chargé avant votre clic.</p>
        <button v-if="canNativeShare" type="button" @click="nativeShare">Partager via l'appareil…</button>
        <a v-for="n in networks" :key="n.name" :href="n.href" target="_blank" rel="noopener noreferrer">
          {{ n.name }}<span class="sr-only"> (nouvel onglet)</span>
        </a>
      </div>
    </details>
  </footer>
</template>

<style scoped>
.site-footer {
  position: fixed; left: 8px; bottom: 6px; z-index: 50; display: flex; align-items: center; gap: 10px;
  padding: 4px 12px; border-radius: 999px; background: #0f0d0bcc; backdrop-filter: blur(6px);
  font: 12px/1.6 system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; color: #ece4d4;
}
nav { display: flex; gap: 10px; }
a, summary, button { color: #ece4d4; text-decoration: none; cursor: pointer; }
a:hover, summary:hover, a:focus-visible, summary:focus-visible { color: #f4dc8f; text-decoration: underline; }
a:focus-visible, summary:focus-visible, button:focus-visible { outline: 2px solid #f4dc8f; outline-offset: 2px; }
.share { position: relative; border-left: 1px solid #ece4d444; padding-left: 10px; }
summary { list-style: none; }
summary::-webkit-details-marker { display: none; }
summary::after { content: ' ▴'; font-size: 10px; }
.menu {
  position: absolute; bottom: calc(100% + 10px); left: 0; display: flex; flex-direction: column; gap: 2px;
  min-width: 220px; padding: 10px 12px; border-radius: 8px; background: #17130ff7; border-top: 2px solid #e9c86a;
  box-shadow: 0 10px 30px #000a;
}
.menu a, .menu button { padding: 3px 0; font: inherit; font-size: 13px; text-align: left; background: none; border: none; }
.hint { margin: 0 0 6px; font-size: 11px; color: #b9a98a; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; }
</style>
