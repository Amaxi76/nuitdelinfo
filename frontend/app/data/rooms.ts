import type { ModelKind } from '~/museum/models'
import type { FacadeKind } from '~/museum/facades'
import type { Display } from '~/museum/scenography'
import type { StageKind } from '~/museum/stages'

export interface Exhibit {
  id: string
  name: string
  teaser: string // shown on hover
  description: string // shown on click
  facts: string[]
  model?: ModelKind // built-in model; may be omitted when the exhibit has an external file (data/assets.ts)
  display?: Display // stand, placement, scale and effects; defaults come from the room's stage
  action?: 'decathlon-computer' // custom interactive action instead of opening the text sheet
}

export interface Wall {
  title: string
  exhibits: Exhibit[]
}

// Colours are three.js hex numbers, read by the room decor and its exit door.
export interface Theme {
  wall: number
  floor: number
  accent: number // frieze, door inlay, highlight
  door: number
  light: number
}

// A room has 3 exhibit walls (left, front, right) and the exit door behind the visitor,
// or no walls: then it is the meme arcade (MemeArcade.vue) when `arcade` is set, the cookie lab (CookieLab.vue)
// when `cookieLab` is set, else the toilet rotunda (ToiletRoom.vue).
// Its entrance in the gallery is built by facades[facade].
export interface Room {
  id: string
  name: string
  intro: string
  facade: FacadeKind
  theme: Theme
  stage?: StageKind // interior design, default 'classic'
  walls?: [left: Wall, front: Wall, right: Wall]
  arcade?: boolean
  cookieLab?: boolean
}

export const museumName = "Musée de l'Agora"

// Order here = order of the entrances along the gallery. Add a room by appending an entry.
export const rooms: Room[] = [
  {
    id: 'sports',
    name: 'Galerie Contemporaine du Sport',
    intro: "Une galerie lumineuse dédiée aux grandes icônes du sport moderne et à l'équipement des athlètes.",
    facade: 'sports',
    theme: { wall: 0xf2f2ee, floor: 0xdfc196, accent: 0x3643ba, door: 0x1f2d46, light: 0xfffaf2 },
    stage: 'sportGallery',
    walls: [
      {
        title: 'Kylian Mbappé',
        exhibits: [
          {
            id: 'portrait-mbappe',
            name: 'Kylian Mbappé',
            teaser: 'Icône du football mondial · Cliquer pour la biographie',
            description:
              "Attaquant explosif et capitaine de l'équipe de France, Kylian Mbappé incarne la vitesse et la créativité du football contemporain. Sacré champion du monde à seulement 19 ans en 2018, il a marqué l'histoire des finales de Coupe du monde par un triplé mémorable en 2022.",
            facts: [
              'Champion du monde 2018 avec l’équipe de France',
              'Meilleur buteur de la Coupe du monde 2022 (8 buts, dont un triplé en finale)',
              'Multiple meilleur buteur de Ligue 1 et capitaine des Bleus',
            ],
            model: 'portraitMbappe',
            display: { stand: 'none', at: [0, 5.95], radius: 1.15, fx: { light: 28 } },
          },
        ],
      },
      {
        title: 'Poste Interactif · Decathlon',
        exhibits: [
          {
            id: 'ordinateur-decathlon',
            name: 'Poste informatique',
            teaser: "Cliquer pour consulter l'ordinateur",
            description: "Accédez au catalogue sportif Decathlon directement depuis le poste interactif de la galerie.",
            facts: ['Catalogue chargé dynamiquement depuis les données Decathlon du projet'],
            model: 'sportComputer',
            action: 'decathlon-computer',
            display: { stand: 'none', at: [0, 2.65], radius: 1.0, fx: { light: 24 } },
          },
        ],
      },
      {
        title: 'Léon Marchand',
        exhibits: [
          {
            id: 'portrait-marchand',
            name: 'Léon Marchand',
            teaser: 'Quadruple champion olympique · Cliquer pour la biographie',
            description:
              "Prodige de la natation française, Léon Marchand a électrisé les Jeux olympiques de Paris 2024 en remportant quatre titres olympiques individuels (400 m 4 nages, 200 m papillon, 200 m brasse et 200 m 4 nages), accompagnés de quatre records olympiques.",
            facts: [
              '4 médailles d’or individuelles aux Jeux olympiques de Paris 2024',
              'Recordman du monde du 400 m quatre nages (4 min 02 s 50)',
              'Premier nageur à remporter le 200 m papillon et le 200 m brasse le même soir aux JO',
            ],
            model: 'portraitMarchand',
            display: { stand: 'none', at: [0, 5.95], radius: 1.15, fx: { light: 28 } },
          },
        ],
      },
    ],
  },
  {
    id: 'technologies',
    name: 'La Galerie des Innovations et des Technologies du Futur',
    intro: "Puces, écrans et machines autonomes : comment l'informatique a changé le quotidien.",
    facade: 'tech',
    theme: { wall: 0x1d2228, floor: 0x15181c, accent: 0x38d6ff, door: 0x0e1114, light: 0xe8f4ff },
    walls: [
      {
        title: 'Les communications',
        exhibits: [
          {
            id: 'smartphone',
            name: 'Smartphone',
            teaser: 'Un ordinateur dans la poche',
            description:
              "Le smartphone réunit téléphone, appareil photo, GPS et ordinateur. Le premier, l'IBM Simon, date de 1994 ; l'écran tactile capacitif s'est généralisé à partir de 2007.",
            facts: ['IBM Simon (1994) : premier smartphone', 'Écran tactile capacitif généralisé dès 2007', 'Capteurs : GPS, accéléromètre, gyroscope, boussole'],
            model: 'smartphone',
          },
        ],
      },
      {
        title: 'Le calcul',
        exhibits: [
          {
            id: 'puce',
            name: 'Microprocesseur',
            teaser: 'Des milliards de transistors sur quelques millimètres',
            description:
              "Le microprocesseur rassemble sur une seule puce de silicium toutes les unités de calcul d'un ordinateur. Le premier modèle commercial, l'Intel 4004, comptait 2 300 transistors ; les puces actuelles en comptent des dizaines de milliards.",
            facts: ['Intel 4004 (1971) : 2 300 transistors', 'Loi de Moore (1965) : le nombre de transistors double régulièrement', 'Gravure actuelle : quelques nanomètres'],
            model: 'chip',
          },
        ],
      },
      {
        title: 'Les machines autonomes',
        exhibits: [
          {
            id: 'drone',
            name: 'Drone quadricoptère',
            teaser: 'Quatre hélices et un cerveau électronique',
            description:
              "Un quadricoptère vole grâce à quatre rotors : deux tournent dans un sens, deux dans l'autre, ce qui annule le couple et stabilise l'appareil. Un calculateur corrige la vitesse de chaque moteur des centaines de fois par seconde.",
            facts: ['2 rotors horaires, 2 anti-horaires', 'Stabilisé par gyroscopes et accéléromètres', 'Usages : photo, secours, agriculture, livraison'],
            model: 'drone',
          },
        ],
      },
    ],
  },
  {
    id: 'automobile',
    name: 'Le Palais des Légendes Automobiles',
    intro: "Un siècle d'histoire de la voiture, des pionniers aux voitures de demain.",
    facade: 'automobile',
    theme: { wall: 0xd8d6d2, floor: 0x2c2c2e, accent: 0xb8bcc2, door: 0x1a1a1c, light: 0xf4f6ff },
    stage: 'showroom',
    walls: [
      {
        title: 'Pionniers et mécanique',
        exhibits: [
          {
            id: 'wood-wheel',
            name: 'Roue à rayons en bois',
            teaser: "Héritée des calèches, la roue des premières automobiles",
            description:
              "Les premières automobiles reprenaient les roues « d'artillerie » en bois des voitures à chevaux. Le pneumatique démontable, popularisé par les frères Michelin, a transformé le confort et la fiabilité de l'automobile.",
            facts: ['Rayons en bois cerclés de métal', 'Pneu gonflable pour vélo : Dunlop, 1888', 'Pneu automobile Michelin : Paris–Bordeaux 1895'],
            model: 'woodWheel',
            display: { at: [-2.8, 5.6] },
          },
          {
            id: 'engine',
            name: 'Moteur 4 temps',
            teaser: 'Admission, compression, combustion, échappement',
            description:
              "Le moteur à combustion interne à quatre temps transforme l'explosion d'un mélange air-carburant en mouvement. Les pistons montent et descendent et font tourner le vilebrequin, qui entraîne les roues.",
            facts: ['Cycle décrit par Beau de Rochas en 1862', 'Premier moteur fonctionnel : Nikolaus Otto, 1876', 'Pistons 1 et 4 bougent ensemble, 2 et 3 en opposition'],
            model: 'engine',
            display: { at: [0.6, 6.0] },
          },
          {
            id: 'gearbox',
            name: 'Engrenages de boîte de vitesses',
            teaser: 'Changer le rapport entre moteur et roues',
            description:
              "Une boîte de vitesses combine des engrenages de tailles différentes : un petit pignon entraîné par une grande roue tourne plus vite, et inversement. On adapte ainsi la force et la vitesse aux conditions de route.",
            facts: ['Système Panhard & Levassor, 1891', 'Synchroniseurs : Cadillac, 1928', 'Ici, rapport 16 dents / 10 dents = 1,6'],
            model: 'gearbox',
            display: { at: [-5.0, 7.4] },
          },
          {
            id: 'amphibie',
            name: 'Voiture amphibie',
            teaser: 'Elle quitte la route et prend la mer sans changer de véhicule',
            description:
              'Dans les années 1960, l\'Amphicar 770 prouve qu\'une même voiture peut rouler sur la route puis entrer dans un lac. Sa coque étanche flotte, et deux hélices placées sous le pare-chocs arrière la propulsent ; les roues avant servent de gouvernail. Son nom résume ses ambitions : 7 nœuds sur l\'eau, 70 mph sur terre.',
            facts: [
              'Amphicar 770 : produite de 1961 à 1968, environ 3 800 exemplaires',
              'Deux hélices arrière, les roues avant font gouvernail',
              'Feux de navigation : rouge à bâbord, vert à tribord',
              'Traversée de la Manche en 1965',
            ],
            model: 'amphibious',
            display: { stand: 'pool', at: [-2.2, 11.2], radius: 2.7, fx: { lift: 0, float: 0, spin: 0.08 } },
          },
          {
            id: 'mclaren-mp4-21',
            name: 'McLaren MP4-21 (2006)',
            teaser: 'La McLaren-Mercedes de la première saison des V8',
            description:
              'En 2006, la Formule 1 abandonne les V10 pour des V8 de 2,4 litres. McLaren y engage la MP4-21, propulsée par le V8 Mercedes-Benz, pilotée par Kimi Räikkönen et Juan Pablo Montoya, remplacé en cours de saison par Pedro de la Rosa. Rapide en qualifications, elle ne remporte pourtant aucune course.',
            facts: [
              'Moteur : V8 Mercedes-Benz de 2,4 L, nouveau règlement 2006',
              'Pilotes : Kimi Räikkönen, Juan Pablo Montoya puis Pedro de la Rosa',
              'Aucune victoire en 2006, une première pour McLaren depuis 1996',
              'Modèle présenté ici dans sa livrée du début de saison',
            ],
            display: { stand: 'paddock', at: [4.2, 11.6], radius: 2.4, fx: { spin: 0.1, lift: 0.03 } },
          },
        ],
      },
      {
        title: 'Les icônes',
        exhibits: [
          {
            id: 'f1-2011',
            name: 'Formule 1 de 2011',
            teaser: 'La saison de l’aileron mobile et des pneus Pirelli',
            description:
              'La saison 2011 bouleverse la Formule 1 : l\'aileron arrière mobile (DRS) s\'ouvre dans les lignes droites pour faciliter les dépassements, le KERS récupère l\'énergie du freinage, et Pirelli devient le fournisseur unique de pneumatiques. Les monoplaces arborent un « aileron de requin » sur le capot moteur.',
            facts: [
              'DRS : volet arrière qui s’ouvre en ligne droite (introduit en 2011)',
              'KERS : environ 80 ch supplémentaires pendant quelques secondes',
              'Pirelli, fournisseur unique de pneus dès 2011',
              'Champion 2011 : Sebastian Vettel',
            ],
            model: 'f1',
            display: { stand: 'paddock', at: [-6.2, 10], radius: 2.7, fx: { spin: 0.1, lift: 0.03 } },
          },
          {
            id: 'delorean',
            name: 'DeLorean DMC-12',
            teaser: 'La machine à remonter le temps la plus célèbre du cinéma',
            description:
              'Carrosserie en acier inoxydable brossé, portes papillon, ligne en coin dessinée par Giugiaro : la DMC-12 n\'a été produite que deux ans, mais le film « Retour vers le futur » (1985) en a fait une légende.',
            facts: [
              'Produite de 1981 à 1983, environ 9 000 exemplaires',
              'Panneaux de carrosserie en inox brossé, jamais peints',
              'Portes papillon articulées au toit',
              'Dans le film : 88 mph et 1,21 gigawatt pour voyager dans le temps',
              'Modèle 3D : Ddiaz Design (Sketchfab), licence CC BY-NC-SA 4.0',
            ],
            model: 'delorean',
            display: { stand: 'platform', at: [0, 10.6], radius: 2.9, fx: { light: 140, spin: 0.08 } },
          },
          {
            id: 'supra-gr',
            name: 'Toyota GR Supra',
            teaser: 'Long capot, six cylindres en ligne et propulsion',
            description:
              'La cinquième génération de Supra renoue en 2019 avec la recette des grandes sportives : six cylindres en ligne de 3 litres, propulsion, capot interminable et toit « double bulle ». Ses phares s\'allument pour vous saluer.',
            facts: [
              'Génération A90, présentée en 2019',
              '6 cylindres en ligne 3,0 L turbo, 340 ch (version européenne)',
              'Développée conjointement avec la BMW Z4',
              'Héritière de la Supra A80 des années 1990',
            ],
            model: 'supra',
            display: { stand: 'platform', at: [6.2, 10], radius: 2.6, fx: { spin: 0.14 } },
          },
        ],
      },
      {
        title: "L'ère électrique et au-delà",
        exhibits: [
          {
            id: 'battery',
            name: 'Batterie lithium-ion',
            teaser: 'Le réservoir d’énergie des voitures modernes',
            description:
              "Une batterie de voiture électrique assemble des centaines ou milliers de cellules lithium-ion. Les ions lithium circulent entre deux électrodes lors de la charge et de la décharge.",
            facts: ['Commercialisée par Sony en 1991', 'Prix Nobel de chimie 2019 : Goodenough, Whittingham, Yoshino', 'Cellules regroupées en modules, puis en pack'],
            model: 'battery',
            display: { at: [0.5, 6.0] },
          },
          {
            id: 'voiture-volante',
            name: 'Voiture volante',
            teaser: 'Le rêve de tous les embouteillages',
            description:
              'Promise depuis les années 1950, la voiture volante s\'approche enfin de la réalité grâce aux moteurs électriques et aux rotors carénés. Ce prototype de démonstration se maintient en vol stationnaire grâce à quatre soufflantes pilotées par ordinateur.',
            facts: [
              'Quatre soufflantes carénées, deux par sens de rotation',
              'Vol stationnaire stabilisé par calculateur',
              'Décollage et atterrissage verticaux',
              'Premier « aérocar » certifié : Taylor Aerocar, 1956',
            ],
            model: 'flyingCar',
            display: { stand: 'platform', at: [-3.6, 10.4], radius: 2.8, fx: { lift: 1.0, float: 0.08, floatSpeed: 1.1, spin: 0.1, halo: 0x5fd8ff, haloIntensity: 0.45, shadow: 0.35 } },
          },
          {
            id: 'voiture-gonflable',
            name: 'Voiture gonflable',
            teaser: 'Révolution du stationnement : elle se range dans un sac',
            description:
              'Présentée avec le plus grand sérieux par ses inventeurs, la voiture gonflable promet de résoudre à jamais le problème du stationnement : une fois arrivé, on la dégonfle et on la plie. Les essais de sécurité sont jugés « rebondissants ». Une pompe à pied est fournie.',
            facts: [
              'Carrosserie en PVC soudé haute fréquence',
              'Gonflage complet : 45 minutes de pompe à pied',
              'Pneus et pare-chocs : déjà gonflés, par définition',
              'Ne pas garer à côté d’un cactus',
            ],
            model: 'inflatableCar',
            display: { stand: 'platform', at: [4.4, 10], radius: 2.6, fx: { lift: 0.02, float: 0, spin: 0.15 } },
          },
        ],
      },
    ],
  },
  {
    id: 'gourmandise',
    name: 'Le Laboratoire des Cookies',
    intro: 'Usine à biscuits et laboratoire numérique : cinq cookies en lévitation, et leurs secrets gravés au dos.',
    facade: 'cookie',
    theme: { wall: 0xe3c9a0, floor: 0x4a2a17, accent: 0xc8873a, door: 0x3b2012, light: 0xffe2b8 },
    cookieLab: true, // square lab with 5 flipping cookies and a portal exit, see components/CookieLab.vue and data/cookies.ts
  },
  {
    id: 'jeux',
    name: 'Le Palais des Jeux et des Grandes Chances',
    intro: 'Roulette, dés et jetons : le hasard, le luxe et l’art de jouer.',
    facade: 'casino',
    theme: { wall: 0x2a1418, floor: 0x14100e, accent: 0xd4af37, door: 0x5a0f16, light: 0xffe2b0 },
    walls: [
      {
        title: 'La roulette',
        exhibits: [
          {
            id: 'roulette',
            name: 'Roulette européenne',
            teaser: '37 cases, un seul zéro',
            description:
              "La roulette européenne compte 37 cases, de 0 à 36. Le zéro unique a été introduit en 1843 par François et Louis Blanc à Bad Homburg ; François Blanc dirigea ensuite le Casino de Monte-Carlo, ouvert en 1863.",
            facts: ['37 cases numérotées de 0 à 36', 'Zéro unique : frères Blanc, 1843', 'Casino de Monte-Carlo : 1863'],
            model: 'roulette',
          },
        ],
      },
      {
        title: 'Les dés',
        exhibits: [
          {
            id: 'des',
            name: 'Paire de dés',
            teaser: 'Le plus vieux jeu de hasard',
            description:
              "Les dés font partie des plus anciens objets de jeu connus : certains, retrouvés en Iran, ont environ 5 000 ans. Sur un dé à six faces classique, les faces opposées totalisent toujours sept.",
            facts: ['Parmi les plus anciens : environ 5 000 ans', 'Faces opposées : total de 7', '36 combinaisons possibles avec deux dés'],
            model: 'dice',
          },
        ],
      },
      {
        title: 'Les jetons',
        exhibits: [
          {
            id: 'jetons',
            name: 'Jetons de casino',
            teaser: 'La monnaie des tables de jeu',
            description:
              "Aux tables, l'argent liquide est échangé contre des jetons dont la couleur indique la valeur. Ils accélèrent le jeu, simplifient le comptage et portent des motifs de sécurité contre la contrefaçon.",
            facts: ['La couleur indique la valeur', 'Plus rapides à compter que des billets', 'Motifs et puces contre la contrefaçon'],
            model: 'chips',
          },
        ],
      },
    ],
  },
  {
    id: 'commodites',
    name: "Le Musée des Commodités et de l'Hygiène",
    intro: 'Une rotonde de marbre et d’or consacrée à un chef-d’œuvre : les toilettes au coquillage.',
    facade: 'toilets',
    theme: { wall: 0xf3eee6, floor: 0x1c1a18, accent: 0xd4af37, door: 0x1a1410, light: 0xffe6c0 },
    // No walls: a marble rotunda around a single centrepiece, see components/ToiletRoom.vue and data/toilettes.ts.
  },
  {
    id: 'memes',
    name: 'Le Musée de la Culture Internet et des Mèmes',
    intro: 'Une borne d’arcade géante et dix cartes collector : les mèmes qui ont fait Internet.',
    facade: 'memes',
    theme: { wall: 0x23203a, floor: 0x121018, accent: 0xff4fd8, door: 0x1a1726, light: 0xf2e8ff },
    arcade: true, // a giant arcade cabinet of meme cards, see components/MemeArcade.vue and data/memes.ts
  },
]
