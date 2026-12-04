import type { ModelKind } from '~/museum/models'

// Centrepiece of the toilet rotunda (components/ToiletRoom.vue) and its scientific sheet.
// The 3D model: `model` is the built-in placeholder; to show the real file, add an entry keyed by `id`
// ('toilette-coquillage') in data/assets.ts, e.g. { src: '/models/toilettes/toilettes-coquillage.glb', size: 1.2 }.
export interface Section {
  title: string
  paragraphs: string[]
  specs?: [label: string, value: string][]
}

export const centerpiece = {
  id: 'toilette-coquillage',
  name: 'Toilettes au coquillage',
  teaser: 'Système intégré d’évacuation gravitaire et d’essuyage conchyliologique',
  model: 'shellToilet' as ModelKind,
  reference: 'Fiche technique n° WC-3S/ϕ — Classification : Patrimoine sanitaire de l’humanité',
  sections: [
    {
      title: 'Présentation générale',
      paragraphs: [
        'L’installation présentée au centre de cette rotonde constitue l’aboutissement de plusieurs millénaires de recherche fondamentale en ingénierie de la position assise. Elle associe deux sous-systèmes hautement spécialisés : un module d’évacuation gravitaire à flux hydrique contrôlé (communément désigné sous le terme vernaculaire de « toilettes ») et une interface biomimétique nacrée à friction ergonomique (dite « coquillage »).',
        'La synergie de ces deux composants permet la réalisation intégrale du cycle de transit post-digestif, depuis la phase d’assise jusqu’à la phase terminale d’essuyage, sans recours à aucune technologie extérieure. Les experts s’accordent à considérer cet ensemble comme un système fermé, autonome et, à ce jour, indépassable.',
        'Le visiteur est invité à observer l’objet avec le recueillement qu’impose son importance historique.',
      ],
    },
    {
      title: 'Principe de fonctionnement ergonomique',
      paragraphs: [
        'Phase 1 — Initialisation posturale. L’utilisateur procède à l’abaissement contrôlé de son centre de gravité jusqu’à l’établissement d’un contact surfacique stable entre la région glutéale et l’anneau d’assise. Ce couplage mécanique, dit « interface fesse-lunette », est maintenu par la seule action de la gravité terrestre (9,81 m/s²), ce qui dispense le système de toute alimentation électrique.',
        'Phase 2 — Transit. Les effluents biologiques sont acheminés vers la cuvette selon une trajectoire verticale descendante. Les études menées en laboratoire confirment que le sens de chute est systématiquement orienté du haut vers le bas, conformément aux prédictions de la mécanique newtonienne.',
        'Phase 3 — Protocole d’essuyage post-transit. L’utilisateur saisit l’interface conchyliologique par sa charnière et applique un mouvement de translation antéro-postérieure. La surface nervurée du coquillage, optimisée par plusieurs millions d’années d’évolution marine, assure un coefficient d’adhérence résiduelle proche de zéro. Le sens du mouvement (de l’avant vers l’arrière) est une recommandation normative non négociable.',
        'Phase 4 — Évacuation. L’actionnement du levier déclenche la libération d’un volume hydrique calibré, générant un vortex auto-nettoyant. Les effluents quittent alors définitivement le périmètre d’étude. Leur destination ultérieure n’entre pas dans le champ de la présente fiche.',
      ],
    },
    {
      title: 'Spécifications techniques du coquillage',
      paragraphs: [
        'Le coquillage repose sur une optimisation avancée de la courbure conchyliologique : sa géométrie radiale à nervures divergentes répartit la pression d’essuyage sur une surface de contact maximale, tandis que sa face interne nacrée, composée d’aragonite biogénique, garantit une glisse premium de grade muséal.',
      ],
      specs: [
        ['Matériau', 'Nacre (aragonite CaCO₃ + conchyoline), origine marine certifiée'],
        ['Nombre de nervures actives', '9 (± 0 selon les dernières mesures)'],
        ['Rayon de courbure optimal', '0,2 m, soit l’équivalent d’un coquillage'],
        ['Surface utile d’essuyage', '0,0628 m² (deux faces dont une seule recommandée)'],
        ['Coefficient de friction glutéale', 'μ = 0,42 (sec) ; non mesuré (humide)'],
        ['Couple de préhension recommandé', '0,3 N·m, poignet souple'],
        ['Cycles d’essuyage avant réforme', 'Inconnu : aucun volontaire n’a souhaité poursuivre le protocole'],
        ['Débit du module hydrique', '6 L par cycle, soit 6 L par cycle'],
        ['Hauteur d’assise normalisée', '42 cm au-dessus du niveau du sol'],
        ['Rotation de présentation', '0,4 rad/s, solennelle'],
        ['Indice de confort ressenti', '3 étoiles sur un nombre d’étoiles non communiqué'],
      ],
    },
    {
      title: 'Impact sur la civilisation',
      paragraphs: [
        'Il est désormais établi que l’humanité se divise en deux époques : avant et après la conjonction du module hydrique et de l’interface conchyliologique. Avant, l’individu devait improviser. Après, il dispose d’un protocole.',
        'Sur le plan sociologique, le dispositif a permis l’émergence d’un rituel quotidien universel, pratiqué en moyenne 2 554 fois par an et par personne, soit davantage que la plupart des fêtes nationales. Sur le plan économique, il a libéré un temps de réflexion assise estimé à 1,5 année par vie humaine, à l’origine présumée de nombreuses découvertes majeures.',
        'Les projections futuristes envisagent une version 2.0 dotée d’un coquillage connecté, capable de transmettre en temps réel un rapport d’essuyage à l’utilisateur. Le comité d’éthique du musée s’y oppose fermement.',
        'Conclusion : l’objet exposé démontre qu’il est possible de s’asseoir, puis de s’essuyer avec un coquillage. Cette fiche, fruit de onze ans de recherche, en apporte la preuve définitive.',
      ],
    },
  ] satisfies Section[],
}
