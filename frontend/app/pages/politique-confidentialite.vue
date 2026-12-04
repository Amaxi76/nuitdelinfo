<script setup lang="ts">
import { legal } from '~/data/legal'
import { AUDIENCE_OPTOUT_KEY, isAudienceOptedOut, setAudienceOptOut } from '~/utils/audienceOptOut'

const { editor, publicationDirector: dir, host, cnil, evaluationEnd } = legal

// Droit d'opposition à la mesure d'audience (rendu côté client uniquement).
const mounted = ref(false)
const optedOut = ref(false)
onMounted(() => {
  mounted.value = true
  optedOut.value = isAudienceOptedOut()
})
function toggleOptOut() {
  optedOut.value = !optedOut.value
  setAudienceOptOut(optedOut.value)
}
</script>

<template>
  <LegalDocument
    title="Politique de confidentialité"
    intro="Ce document décrit exactement ce que fait ce site, conformément aux articles 5, 6, 13 et 25 du RGPD et à l'article 82 de la loi Informatique et Libertés."
  >
    <p class="note">
      <strong>En bref :</strong> aucun cookie, aucun traceur publicitaire, aucun script ni police chargé depuis un service tiers.
      Aucune donnée personnelle identifiante n'est conservée. Seules des statistiques de consultation agrégées et anonymes
      (pages vues, horodatage) sont traitées. Aucun bandeau de consentement n'est donc nécessaire.
    </p>

    <h2>1. Responsable de traitement</h2>
    <p>
      L'équipe « {{ editor.team }} » ({{ editor.status }}, {{ editor.school }}), représentée par
      {{ dir.name }}, {{ dir.role }} — <a :href="`mailto:${dir.email}`">{{ dir.email }}</a>.
      Adresse postale : {{ editor.address }}.
    </p>

    <h2>2. Données traitées, finalités, bases légales et durées</h2>

    <h3>2.1 Mesure d'audience anonyme (compteur maison)</h3>
    <p>
      À chaque page affichée, votre navigateur envoie à notre serveur <strong>uniquement le chemin de la page</strong>
      (ex. <code>/hall</code>). Nous enregistrons ce chemin, ramené à une liste fermée de pages du site, la source
      (<em>web</em> ou <em>terminal</em> pour l'interface <code>curl</code>) et l'horodatage à la seconde.
      <strong>Nous n'enregistrons ni adresse IP, ni navigateur, ni page de provenance, ni identifiant.</strong>
      Rien n'est lu ni écrit sur votre appareil pour cette mesure.
    </p>
    <dl>
      <dt>Finalité</dt><dd>Connaître la fréquentation des pages du musée ; preuve de fonctionnement pour le jury.</dd>
      <dt>Base légale</dt><dd>Intérêt légitime (art. 6.1.f RGPD) à mesurer l'audience de notre site. Mesure conforme aux conditions d'exemption de consentement de la CNIL (finalité strictement limitée, données anonymes et agrégées, aucun recoupement, aucune transmission à des tiers).</dd>
      <dt>Durée de conservation</dt><dd>Jusqu'à l'issue de l'évaluation du défi, soit le {{ evaluationEnd }}, date à laquelle la base est supprimée. Par sécurité, une purge automatique efface en outre toute page vue de plus de 25 mois.</dd>
      <dt>Accès</dt><dd>Statistiques agrégées publiques en lecture seule : <NuxtLink to="/stats">/stats</NuxtLink>.</dd>
    </dl>
    <div class="optout">
      <p><strong>Droit d'opposition.</strong> Même anonyme, vous pouvez refuser d'être compté sur ce navigateur.</p>
      <template v-if="mounted">
        <p>
          État actuel : <strong>{{ optedOut ? 'vos visites ne sont pas comptées' : 'vos visites sont comptées de façon anonyme' }}</strong>.
        </p>
        <button type="button" :aria-pressed="optedOut" @click="toggleOptOut">
          {{ optedOut ? 'Être à nouveau compté' : 'Ne plus être compté' }}
        </button>
      </template>
      <p v-else>Activez JavaScript pour gérer ce choix (sans JavaScript, aucune page vue web n'est envoyée).</p>
    </div>

    <h3>2.2 Livre d'or (facultatif)</h3>
    <p>
      Si vous signez le livre d'or (depuis le hall ou avec <code>curl</code>), nous enregistrons le nom ou pseudonyme saisi
      (facultatif, « Visiteur anonyme » par défaut, 28 caractères max.), votre message (160 caractères max.), la date et
      la source (web / terminal). Ces informations sont <strong>publiées</strong> sur le site et dans l'interface terminal.
      N'y indiquez pas d'information permettant de vous identifier.
    </p>
    <dl>
      <dt>Finalité</dt><dd>Permettre aux visiteurs de laisser un message public.</dd>
      <dt>Base légale</dt><dd>Consentement (art. 6.1.a RGPD), exprimé par l'envoi volontaire du message ; retrait possible à tout moment par e-mail.</dd>
      <dt>Durée de conservation</dt><dd>En mémoire vive du serveur uniquement : seuls les 50 derniers messages sont gardés, et tout est effacé au redémarrage de l'instance Cloudflare Workers, au plus tard le {{ evaluationEnd }}.</dd>
    </dl>

    <h3>2.3 « Coups de cœur » sur les œuvres</h3>
    <p>
      Un clic sur « J'aime » incrémente un simple compteur par œuvre. Aucune information sur vous n'est associée au vote.
      Conservation en mémoire vive du serveur, au plus tard jusqu'au {{ evaluationEnd }}. Base légale : intérêt légitime (art. 6.1.f).
    </p>

    <h3>2.4 Fonctionnement technique et sécurité (hébergeur)</h3>
    <p>
      Pour vous transmettre les pages, l'hébergeur Cloudflare traite nécessairement votre adresse IP et les en-têtes
      techniques de vos requêtes, de manière transitoire. Le site n'enregistre pas ces données : la journalisation
      applicative de Cloudflare (Workers Logs) est désactivée. Cloudflare peut conserver brièvement des journaux de sécurité
      (protection contre les attaques) selon sa propre politique.
    </p>
    <dl>
      <dt>Base légale</dt><dd>Intérêt légitime (art. 6.1.f) à fournir un site disponible et sécurisé.</dd>
      <dt>Durée</dt><dd>Non conservées par l'équipe ; côté Cloudflare, selon sa <a :href="host.privacy" target="_blank" rel="noopener noreferrer">politique de confidentialité</a>.</dd>
    </dl>

    <h3>2.5 Contact par e-mail</h3>
    <p>
      Si vous nous écrivez, nous traitons votre adresse e-mail et le contenu du message pour vous répondre
      (base légale : intérêt légitime, art. 6.1.f ; pour une demande d'exercice de droits : obligation légale, art. 6.1.c).
      Conservation : le temps de traiter la demande (1 mois maximum, art. 12 RGPD), puis suppression.
    </p>

    <h2>3. Stockage sur votre appareil (cookies, localStorage…)</h2>
    <p>Inventaire exhaustif, établi à partir du code source du site :</p>
    <div class="table-wrap">
      <table>
        <thead><tr><th>Élément</th><th>Finalité</th><th>Durée</th><th>Consentement ?</th></tr></thead>
        <tbody>
          <tr><td>Cookies</td><td colspan="2">Aucun cookie n'est déposé, ni par le site, ni par un tiers.</td><td>—</td></tr>
          <tr>
            <td><code>localStorage</code> : <code>{{ AUDIENCE_OPTOUT_KEY }}</code></td>
            <td>Mémoriser votre opposition à la mesure d'audience. Créé <strong>uniquement</strong> si vous cliquez sur « Ne plus être compté ».</td>
            <td>Jusqu'à ce que vous cliquiez sur « Être à nouveau compté » ou effaciez les données du site.</td>
            <td>Non : strictement nécessaire pour respecter votre choix (art. 82 LIL).</td>
          </tr>
          <tr>
            <td><code>sessionStorage</code> : <code>vue-router:scroll</code></td>
            <td>Mémoriser la position de défilement des pages pour le bouton « Précédent » (fonctionnement interne du routeur Vue). Ne contient que des positions de défilement.</td>
            <td>Effacé à la fermeture de l'onglet.</td>
            <td>Non : strictement nécessaire à la navigation (art. 82 LIL).</td>
          </tr>
          <tr>
            <td><code>sessionStorage</code> : <code>nuxt:reload</code>, <code>nuxt:reload:state</code></td>
            <td>Créés uniquement si une page doit être rechargée après une mise à jour du site (évite une boucle de rechargement). Ne contiennent que le chemin de la page et l'état technique de l'application.</td>
            <td>Effacés à la fermeture de l'onglet.</td>
            <td>Non : strictement nécessaire au fonctionnement du site.</td>
          </tr>
          <tr><td>IndexedDB, cache applicatif</td><td colspan="2">Non utilisés.</td><td>—</td></tr>
          <tr>
            <td>Mémoire de la page (non persistante)</td>
            <td>Jetons virtuels de la salle Casino (sans argent réel), état des jeux, préférence « son coupé », sons générés dans le navigateur.</td>
            <td>Effacés dès que vous quittez la salle ou fermez l'onglet.</td>
            <td>Non : rien n'est stocké sur l'appareil.</td>
          </tr>
        </tbody>
      </table>
    </div>

    <h2>4. Contenus et services tiers</h2>
    <ul>
      <li><strong>Aucun script, police ou vidéo tiers</strong> : la police « Press Start 2P » et tous les modèles 3D sont servis par notre propre domaine.</li>
      <li><strong>Visuels Decathlon</strong> : relayés par notre serveur. Votre navigateur ne contacte jamais Decathlon ; aucune donnée vous concernant ne lui est transmise.</li>
      <li>
        <strong>Boutons de partage</strong> (Bluesky, LinkedIn, Facebook, X, WhatsApp, e-mail) : ce sont de simples liens.
        Aucun bouton, script ou image de ces réseaux n'est chargé sur nos pages ; le réseau choisi n'est contacté que si vous
        cliquez, et applique alors sa propre politique. Ils ne relèvent donc pas du consentement.
      </li>
      <li>Les liens vers decathlon.fr ou d'autres sites ne sont suivis que sur votre clic.</li>
    </ul>

    <h2>5. Sous-traitants et destinataires</h2>
    <div class="table-wrap">
      <table>
        <thead><tr><th>Destinataire</th><th>Rôle</th><th>Données</th><th>Localisation</th></tr></thead>
        <tbody>
          <tr>
            <td>{{ host.name }}<br><small>{{ host.address }}</small></td>
            <td>Sous-traitant : hébergement (Cloudflare Workers) et base de statistiques (Cloudflare D1)</td>
            <td>IP et en-têtes (transitoires) ; pages vues anonymes ; livre d'or et coups de cœur</td>
            <td>
              Réseau mondial (le serveur le plus proche du visiteur) ; base de statistiques D1 en juridiction <strong>Union européenne</strong>.
              Transferts hors UE encadrés par le Data Privacy Framework UE–États-Unis (Cloudflare est certifié) et les clauses
              contractuelles types de son <a :href="host.dpa" target="_blank" rel="noopener noreferrer">accord de sous-traitance</a>.
            </td>
          </tr>
          <tr>
            <td>Outil d'audience</td>
            <td>Compteur maison, développé et exploité par l'équipe — aucun service d'analyse externe</td>
            <td>Pages vues anonymes</td>
            <td>Stocké chez Cloudflare D1 (UE), voir ci-dessus</td>
          </tr>
          <tr>
            <td>{{ editor.school }}</td>
            <td>Messagerie de l'établissement (adresse de contact)</td>
            <td>E-mails reçus</td>
            <td>France</td>
          </tr>
          <tr>
            <td>Public / jury de la Nuit de l'Info</td>
            <td>Lecture des statistiques agrégées et du livre d'or</td>
            <td>Données agrégées ; messages publics</td>
            <td>—</td>
          </tr>
        </tbody>
      </table>
    </div>
    <p>Aucune donnée n'est vendue, louée ni utilisée à des fins publicitaires.</p>

    <h2>6. Protection dès la conception (art. 25 RGPD)</h2>
    <ul>
      <li>Minimisation : la mesure d'audience n'accepte qu'une liste fermée de chemins ; toute autre valeur devient « /autre ».</li>
      <li>Les champs du livre d'or sont limités en longueur et nettoyés de tout caractère de contrôle.</li>
      <li>Communications chiffrées (HTTPS) ; aucune dépendance chargée depuis un domaine tiers.</li>
    </ul>

    <h2>7. Vos droits</h2>
    <p>
      Vous disposez des droits d'accès, de rectification, d'effacement, de limitation, d'opposition et, le cas échéant,
      de retrait du consentement (art. 15 à 21 RGPD). Écrivez à <a :href="`mailto:${dir.email}`">{{ dir.email }}</a> ;
      réponse sous un mois. Les statistiques d'audience étant anonymes, nous ne pouvons pas y retrouver vos visites (art. 11 RGPD) :
      utilisez le bouton d'opposition ci-dessus.
    </p>
    <p>
      Vous pouvez introduire une réclamation auprès de la CNIL — {{ cnil.address }} —
      <a :href="cnil.complaint" target="_blank" rel="noopener noreferrer">cnil.fr/fr/plaintes</a>.
    </p>
  </LegalDocument>
</template>

<style scoped>
.optout { margin: 14px 0 8px; padding: 14px 16px; border: 1px solid #e9c86a66; border-radius: 6px; background: #e9c86a0d; }
.optout p { margin: 0 0 8px; }
.optout button {
  font: inherit; cursor: pointer; padding: 8px 16px; border-radius: 999px; border: 1px solid #e9c86a;
  background: #8a5a2b; color: #fff;
}
.optout button:hover { background: #a06a35; }
</style>
