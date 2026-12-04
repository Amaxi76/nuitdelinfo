<script setup lang="ts">
import { legal } from '~/data/legal'

const { editor, publicationDirector: dir, host, licenses } = legal
</script>

<template>
  <LegalDocument
    title="Mentions légales"
    intro="Informations prévues par l'article 6, III de la loi n° 2004-575 du 21 juin 2004 pour la confiance dans l'économie numérique (LCEN)."
  >
    <h2>1. Éditeur du site</h2>
    <dl>
      <dt>Éditeur</dt><dd>Équipe « {{ editor.team }} »</dd>
      <dt>Statut</dt><dd>{{ editor.status }}. Éditeur non professionnel, sans personnalité morale ni activité commerciale.</dd>
      <dt>Établissement d'enseignement</dt><dd>{{ editor.school }}</dd>
      <dt>Adresse postale</dt><dd>{{ editor.address }}</dd>
      <dt>Téléphone (établissement)</dt><dd><a :href="`tel:${editor.phone.replace(/[^+\d]/g, '').replace('+330', '+33')}`">{{ editor.phone }}</a></dd>
      <dt>Contact</dt><dd><a :href="`mailto:${dir.email}`">{{ dir.email }}</a></dd>
    </dl>

    <h2>2. Directeur de la publication</h2>
    <dl>
      <dt>Nom</dt><dd>{{ dir.name }} ({{ dir.role }})</dd>
      <dt>Contact dédié au défi</dt><dd><a :href="`mailto:${dir.email}`">{{ dir.email }}</a></dd>
    </dl>

    <h2>3. Hébergeur</h2>
    <dl>
      <dt>Raison sociale</dt><dd>{{ host.name }}</dd>
      <dt>Forme</dt><dd>{{ host.form }}</dd>
      <dt>Service utilisé</dt><dd>{{ host.service }}</dd>
      <dt>Adresse</dt><dd>{{ host.address }}</dd>
      <dt>Téléphone</dt><dd>{{ host.phone }}</dd>
      <dt>Site web</dt><dd><a :href="host.website" target="_blank" rel="noopener noreferrer">{{ host.website.replace('https://', '') }}</a></dd>
    </dl>
    <p>
      Le site est exécuté sur le réseau mondial de Cloudflare (serveur le plus proche du visiteur).
      La base de statistiques (Cloudflare D1) est créée avec la juridiction « Union européenne ».
      Les détails sur les données traitées par l'hébergeur figurent dans la
      <NuxtLink to="/politique-confidentialite">politique de confidentialité</NuxtLink>.
    </p>

    <h2>4. Propriété intellectuelle</h2>
    <h3>Créations de l'équipe</h3>
    <ul>
      <li>Code source créé pendant la Nuit de l'Info 2026 : <a :href="licenses.code.url" target="_blank" rel="noopener noreferrer">{{ licenses.code.name }}</a>.</li>
      <li>Contenus originaux (textes, scénographie, textures et modèles procéduraux) : <a :href="licenses.content.url" target="_blank" rel="noopener noreferrer">{{ licenses.content.name }}</a> — attribution à l'équipe « {{ editor.team }} », pas d'usage commercial, partage dans les mêmes conditions.</li>
    </ul>
    <h3>Éléments de tiers</h3>
    <ul>
      <li>Police « Press Start 2P » : © The Press Start 2P Project Authors, SIL Open Font License 1.1 — hébergée sur nos propres serveurs.</li>
      <li>Bibliothèques <em>Nuxt</em>, <em>Vue</em> (MIT) et <em>three.js</em> (MIT).</li>
      <li>Noms, marques, données et visuels de produits Decathlon : propriété de Decathlon SE, reproduits à titre pédagogique et non commercial.</li>
      <li>Modèles 3D de véhicules, portraits et mèmes : propriété de leurs auteurs respectifs, utilisés à des fins pédagogiques et non commerciales.</li>
    </ul>
    <p>Tout ayant droit souhaitant le retrait d'un élément peut écrire à <a :href="`mailto:${dir.email}`">{{ dir.email }}</a> ; il sera retiré sans délai.</p>

    <h2>5. Données personnelles et traceurs</h2>
    <p>
      Le site ne dépose <strong>aucun cookie</strong> et ne charge <strong>aucun script, police ou contenu tiers</strong>.
      La mesure d'audience est anonyme et sans cookie. Tout est détaillé dans la
      <NuxtLink to="/politique-confidentialite">politique de confidentialité</NuxtLink>, et les statistiques sont
      <NuxtLink to="/stats">consultables publiquement</NuxtLink>.
    </p>
  </LegalDocument>
</template>
