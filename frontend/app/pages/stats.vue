<script setup lang="ts">
import type { AudienceSummary } from '../../shared/types/audience'
import { legal } from '~/data/legal'

// Chargé depuis le navigateur (server: false) pour toujours lire la base D1 en direct.
const { data, status, refresh } = useFetch<AudienceSummary>('/api/stats', { server: false })

const maxDay = computed(() => Math.max(1, ...(data.value?.byDay ?? []).map((d) => d.views)))
const fmt = (iso: string) =>
  new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'medium', timeZone: 'Europe/Paris' })
const fmtDay = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })

let timer: ReturnType<typeof setInterval> | undefined
onMounted(() => { timer = setInterval(() => refresh(), 15_000) })
onBeforeUnmount(() => clearInterval(timer))
</script>

<template>
  <LegalDocument
    title="Statistiques d'audience"
    intro="Accès public en lecture seule à notre mesure d'audience maison : sans cookie, sans identifiant, sans adresse IP."
  >
    <p class="note">
      <strong>Visite témoin :</strong> ouvrez n'importe quelle page du musée, puis revenez ici. Elle apparaît dans
      « Dernières pages vues » (actualisation automatique toutes les 15 s, heure de Paris).
    </p>

    <div class="toolbar">
      <button type="button" :disabled="status === 'pending'" @click="refresh()">Actualiser</button>
      <span v-if="data" class="muted">
        Mis à jour le {{ fmt(data.generatedAt) }} · stockage : {{ data.storage === 'd1' ? 'Cloudflare D1 (UE)' : 'mémoire (développement)' }}
      </span>
    </div>

    <p v-if="status === 'error'">Impossible de charger les statistiques pour le moment.</p>
    <template v-else-if="data">
      <div class="tiles">
        <div class="tile"><span class="n">{{ data.total }}</span><span class="l">pages vues au total</span></div>
        <div class="tile"><span class="n">{{ data.today }}</span><span class="l">aujourd'hui (UTC)</span></div>
        <div class="tile"><span class="n">{{ data.bySource.web }}</span><span class="l">via le site web</span></div>
        <div class="tile"><span class="n">{{ data.bySource.terminal }}</span><span class="l">via le terminal (curl)</span></div>
      </div>

      <h2>Dernières pages vues</h2>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Date et heure</th><th>Page</th><th>Source</th></tr></thead>
          <tbody>
            <tr v-for="(h, i) in data.recent" :key="i"><td>{{ fmt(h.at) }}</td><td><code>{{ h.path }}</code></td><td>{{ h.source }}</td></tr>
            <tr v-if="!data.recent.length"><td colspan="3">Aucune visite enregistrée pour l'instant.</td></tr>
          </tbody>
        </table>
      </div>

      <h2>Pages vues par jour (30 derniers jours)</h2>
      <div v-if="data.byDay.length" class="bars" role="img" :aria-label="`Pages vues par jour : ${data.byDay.map((d) => `${d.day} : ${d.views}`).join(', ')}`">
        <div v-for="d in data.byDay" :key="d.day" class="bar">
          <span class="v">{{ d.views }}</span>
          <span class="b" :style="{ height: `${(d.views / maxDay) * 100}%` }" />
          <span class="d">{{ fmtDay(d.day) }}</span>
        </div>
      </div>
      <p v-else class="muted">Pas encore de données.</p>

      <h2>Pages les plus consultées</h2>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Page</th><th>Pages vues</th></tr></thead>
          <tbody>
            <tr v-for="p in data.byPage" :key="p.path"><td><code>{{ p.path }}</code></td><td>{{ p.views }}</td></tr>
          </tbody>
        </table>
      </div>

      <h2>Méthode</h2>
      <ul>
        <li>Une page vue = le chemin de la page, la source (web / terminal) et l'horodatage. Rien d'autre.</li>
        <li>La mesure ne lit ni n'écrit rien sur votre appareil (aucun cookie ni stockage local), sans empreinte ni adresse IP : la mesure est exemptée de consentement.</li>
        <li>Conservation : jusqu'au {{ legal.evaluationEnd }} (fin d'évaluation du défi), purge automatique au-delà de {{ Math.round(data.retentionDays / 30.4) }} mois.</li>
        <li>Données brutes : <a href="/api/stats" target="_blank" rel="noopener">/api/stats</a> (JSON). Détails dans la <NuxtLink to="/politique-confidentialite">politique de confidentialité</NuxtLink>.</li>
        <li>Dossier de conformité remis au jury (registre des traitements, justification des choix) : <a href="/conformite-portail-de-cookies.pdf" target="_blank" rel="noopener">conformite-portail-de-cookies.pdf</a>.</li>
      </ul>
    </template>
    <p v-else class="muted">Chargement…</p>
  </LegalDocument>
</template>

<style scoped>
.toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin: 16px 0; }
.toolbar button { font: inherit; cursor: pointer; padding: 6px 16px; border-radius: 999px; border: 1px solid #e9c86a; background: #8a5a2b; color: #fff; }
.toolbar button:disabled { opacity: 0.6; cursor: progress; }
.muted { color: #a89b84; font-size: 0.88rem; }
.tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 12px; margin: 8px 0 12px; }
.tile { display: flex; flex-direction: column; padding: 14px 16px; border-radius: 6px; background: #221c15; border-top: 2px solid #e9c86a; }
.tile .n { font: 600 2rem/1.1 Georgia, serif; color: #f4dc8f; }
.tile .l { font-size: 0.85rem; color: #b9a98a; }
.bars { display: flex; align-items: flex-end; gap: 6px; height: 180px; padding: 8px 0 0; overflow-x: auto; }
.bar { flex: 1 0 26px; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 4px; }
.bar .b { width: 100%; min-height: 2px; border-radius: 3px 3px 0 0; background: #e9c86a; }
.bar .v { font-size: 0.75rem; color: #ece4d4; }
.bar .d { font-size: 0.7rem; color: #a89b84; }
</style>
