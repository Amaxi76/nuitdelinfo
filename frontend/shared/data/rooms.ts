export type ModelKind =
  | 'woodWheel' | 'engine' | 'gearbox' | 'battery'
  | 'discus' | 'halteres' | 'football'
  | 'smartphone' | 'chip' | 'drone'
  | 'cookie' | 'macarons' | 'chocolateBar'
  | 'roulette' | 'dice' | 'chips'
  | 'toilet' | 'paperRoll' | 'faucet'
  | 'cursor' | 'modem' | 'emoji'
  | 'supra' | 'delorean' | 'f1' | 'amphibious' | 'flyingCar' | 'inflatableCar'

export type FacadeKind = 'sports' | 'tech' | 'automobile' | 'cookie' | 'casino' | 'toilets' | 'memes'
export type StageKind = 'classic' | 'showroom'
export type StandKind = 'plinth' | 'platform' | 'pool' | 'paddock' | 'none'

export interface FxConfig {
  lift: number
  float: number
  floatSpeed: number
  spin: number
  hoverScale: number
  halo: number | null
  haloIntensity: number
  shadow: number
  light: number
}

export interface Display {
  stand?: StandKind
  at?: [side: number, depth: number]
  radius?: number
  scale?: number
  fx?: Partial<FxConfig>
}

export interface Exhibit {
  id: string
  name: string
  teaser: string // shown on hover
  description: string // shown on click
  facts: string[]
  model?: ModelKind // built-in model; may be omitted when the exhibit has an external file (data/assets.ts)
  display?: Display // stand, placement, scale and effects; defaults come from the room's stage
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

// A room has 3 exhibit walls (left, front, right) and the exit door behind the visitor.
// Its entrance in the gallery is built by facades[facade].
export interface Room {
  id: string
  name: string
  intro: string
  facade: FacadeKind
  theme: Theme
  stage?: StageKind // interior design, default 'classic'
  walls: [left: Wall, front: Wall, right: Wall]
}

export const museumName = "Musée de l'Agora"

// Order here = order of the entrances along the gallery. Add a room by appending an entry.
export const rooms: Room[] = [
  {
    id: 'sports',
    name: 'Le Panthéon des Sports et de la Performance',
    intro: "Du stade d'Olympie aux terrains modernes : l'effort, le geste et l'équipement de l'athlète.",
    facade: 'sports',
    theme: { wall: 0xd9c9a8, floor: 0x8a3b2a, accent: 0xb07a3a, door: 0x6b4a2a, light: 0xfff0d8 },
    walls: [
      {
        title: "L'héritage antique",
        exhibits: [
          {
            id: 'disque',
            name: 'Disque de lancer',
            teaser: 'Une épreuve née à Olympie',
            description:
              "Le lancer du disque faisait partie du pentathlon des Jeux olympiques antiques. Le geste de l'athlète a été immortalisé par le Discobole, statue de bronze du sculpteur Myron, connue aujourd'hui par des copies romaines en marbre.",
            facts: ['Épreuve du pentathlon antique', 'Discobole de Myron : vers 450 av. J.-C.', 'Disque masculin actuel : 2 kg'],
            model: 'discus',
          },
        ],
      },
      {
        title: "L'élan et la force",
        exhibits: [
          {
            id: 'halteres',
            name: 'Haltères de saut',
            teaser: 'Des poids pour sauter plus loin',
            description:
              "Les athlètes grecs du saut en longueur tenaient dans chaque main une haltère de pierre ou de métal. En les balançant vers l'avant pendant l'élan puis vers l'arrière à l'atterrissage, ils gagnaient de la distance.",
            facts: ['En pierre ou en plomb', 'Utilisées pour le saut en longueur', 'Ont donné leur nom aux haltères de musculation'],
            model: 'halteres',
          },
        ],
      },
      {
        title: 'Le sport moderne',
        exhibits: [
          {
            id: 'ballon',
            name: 'Ballon de football',
            teaser: '12 pentagones, 20 hexagones',
            description:
              "Le ballon à 32 panneaux noirs et blancs est devenu l'image même du football lors de la Coupe du monde 1970. Son motif, un icosaèdre tronqué, rendait le ballon bien visible sur les téléviseurs en noir et blanc.",
            facts: ['32 panneaux : 12 pentagones et 20 hexagones', 'Circonférence réglementaire : 68 à 70 cm', 'Le décathlon moderne : 10 épreuves sur 2 jours'],
            model: 'football',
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
              'Carrosserie en acier inoxydable brossé, portes papillon, ligne en coin dessinée par Giugiaro : la DMC-12 n\'a été produite que deux ans, mais le film « Retour vers le futur » (1985) en a fait une légende. Approchez-vous : les portes se lèvent et le convecteur temporel s\'éveille.',
            facts: [
              'Produite de 1981 à 1983, environ 9 000 exemplaires',
              'Panneaux de carrosserie en inox brossé, jamais peints',
              'Portes papillon articulées au toit',
              'Dans le film : 88 mph et 1,21 gigawatt pour voyager dans le temps',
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
    name: 'La Galerie des Arts Sucrés et de la Gourmandise',
    intro: 'Cookies, macarons et chocolat : petite histoire des grandes douceurs.',
    facade: 'cookie',
    theme: { wall: 0xf1e2c8, floor: 0x6b4429, accent: 0xc8873a, door: 0x4a2c1a, light: 0xffe4c2 },
    walls: [
      {
        title: 'Le cookie',
        exhibits: [
          {
            id: 'cookie',
            name: 'Cookie aux pépites de chocolat',
            teaser: 'Né dans une auberge du Massachusetts',
            description:
              "Le cookie aux pépites de chocolat est attribué à Ruth Wakefield, qui tenait l'auberge Toll House à Whitman, dans le Massachusetts, à la fin des années 1930. Le mot « cookie » vient du néerlandais koekje, « petit gâteau ».",
            facts: ['Créé vers 1938 par Ruth Wakefield', 'Du néerlandais koekje : petit gâteau', 'Pâte : beurre, sucre, farine, œufs, chocolat'],
            model: 'cookie',
          },
        ],
      },
      {
        title: 'La pâtisserie française',
        exhibits: [
          {
            id: 'macarons',
            name: 'Macarons parisiens',
            teaser: 'Deux coques et une ganache',
            description:
              "Le macaron parisien assemble deux coques d'amande, de sucre et de blanc d'œuf autour d'une garniture. Cette version « garnie » s'est popularisée à Paris au début du XXe siècle.",
            facts: ['Coques : poudre d’amande, sucre, blancs d’œufs', 'Version garnie : début du XXe siècle', 'La collerette à la base s’appelle le « pied »'],
            model: 'macarons',
          },
        ],
      },
      {
        title: 'Le chocolat',
        exhibits: [
          {
            id: 'tablette',
            name: 'Tablette de chocolat',
            teaser: 'Du breuvage maya à la tablette',
            description:
              "Le cacao était consommé en boisson en Mésoamérique bien avant l'arrivée des Européens. La première tablette de chocolat à croquer est produite en Angleterre en 1847 ; le conchage, inventé par Rodolphe Lindt en 1879, rend le chocolat fondant.",
            facts: ['Cacao bu en Mésoamérique depuis plus de 3 000 ans', 'Première tablette : Fry & Sons, 1847', 'Conchage : Rodolphe Lindt, 1879'],
            model: 'chocolateBar',
          },
        ],
      },
    ],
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
    intro: 'Une visite très sérieuse (ou presque) de l’histoire des toilettes et de la propreté.',
    facade: 'toilets',
    theme: { wall: 0xeef1f2, floor: 0x2f4a5c, accent: 0x2f6fa3, door: 0x26445a, light: 0xf2f8ff },
    walls: [
      {
        title: 'La chasse d’eau',
        exhibits: [
          {
            id: 'toilette',
            name: 'Cuvette à chasse d’eau',
            teaser: 'Une invention de la Renaissance',
            description:
              "En 1596, John Harington conçoit une chasse d'eau pour la reine Élisabeth Ire. En 1775, Alexander Cumming brevette le siphon en S, dont l'eau stagnante bloque les odeurs : le principe est toujours utilisé.",
            facts: ['John Harington, 1596', 'Siphon en S : Alexander Cumming, 1775', 'Journée mondiale des toilettes : 19 novembre'],
            model: 'toilet',
          },
        ],
      },
      {
        title: 'Le papier',
        exhibits: [
          {
            id: 'rouleau',
            name: 'Rouleau de papier toilette',
            teaser: 'Un luxe devenu indispensable',
            description:
              "L'usage du papier aux toilettes est mentionné en Chine dès le VIe siècle. Le papier toilette commercial apparaît aux États-Unis en 1857, et les rouleaux perforés se répandent à la fin du XIXe siècle.",
            facts: ['Premier usage documenté : Chine, VIe siècle', 'Papier commercial : Joseph Gayetty, 1857', 'Rouleaux perforés : fin du XIXe siècle'],
            model: 'paperRoll',
          },
        ],
      },
      {
        title: 'Le lavage des mains',
        exhibits: [
          {
            id: 'robinet',
            name: 'Robinet en laiton',
            teaser: 'Le geste qui sauve',
            description:
              "En 1847, le médecin Ignace Semmelweis montre à Vienne que le lavage des mains réduit fortement les décès dans les maternités. L'eau courante au robinet a fait de ce geste une habitude quotidienne.",
            facts: ['Ignace Semmelweis, 1847', 'Lavage recommandé : au moins 20 secondes', 'Le laiton limite naturellement les microbes'],
            model: 'faucet',
          },
        ],
      },
    ],
  },
  {
    id: 'memes',
    name: 'Le Musée de la Culture Internet et des Mèmes',
    intro: 'Modems, curseurs et émojis : les objets et les idées qui sont devenus viraux.',
    facade: 'memes',
    theme: { wall: 0x23203a, floor: 0x121018, accent: 0xff4fd8, door: 0x1a1726, light: 0xf2e8ff },
    walls: [
      {
        title: 'Aux origines',
        exhibits: [
          {
            id: 'curseur',
            name: 'Le curseur de souris',
            teaser: 'La flèche qui pointe le Web',
            description:
              "La souris et son curseur sont présentés au public par Douglas Engelbart en 1968. Le mot « mème », lui, est inventé en 1976 par Richard Dawkins pour désigner une idée qui se propage d'esprit en esprit.",
            facts: ['Souris présentée par Douglas Engelbart, 1968', '« Mème » : Richard Dawkins, 1976', 'Du grec mimêma, « imitation »'],
            model: 'cursor',
          },
        ],
      },
      {
        title: 'Le bruit du modem',
        exhibits: [
          {
            id: 'modem',
            name: 'Modem 56k',
            teaser: 'Le chant de la connexion',
            description:
              "Avant le haut débit, on se connectait par la ligne téléphonique. Le modem « chantait » pour négocier la liaison, et une page lourde pouvait mettre de longues secondes à s'afficher : de quoi rendre virales les images légères et drôles.",
            facts: ['Débit maximal : 56 kbit/s', 'Norme V.90 : 1998', 'Connexion et téléphone ne pouvaient fonctionner ensemble'],
            model: 'modem',
          },
        ],
      },
      {
        title: 'Les émojis',
        exhibits: [
          {
            id: 'emoji',
            name: 'Émoji « larmes de joie »',
            teaser: 'Le mot de l’année 2015',
            description:
              "Les premiers émojis largement diffusés sont dessinés en 1999 par Shigetaka Kurita pour l'opérateur japonais NTT Docomo : 176 pictogrammes de 12 × 12 pixels. En 2015, l'émoji « larmes de joie » est désigné mot de l'année par les dictionnaires Oxford.",
            facts: ['Shigetaka Kurita, 1999 : 176 émojis', 'Grille de 12 × 12 pixels', 'Mot de l’année Oxford 2015'],
            model: 'emoji',
          },
        ],
      },
    ],
  },
]

export interface ExhibitRef {
  room: Room
  wall: Wall
  wallIndex: number
  exhibit: Exhibit
}

export function findRoom(id: string): Room | undefined {
  return rooms.find((room) => room.id === id)
}

export function getAllExhibits(): ExhibitRef[] {
  const list: ExhibitRef[] = []
  for (const room of rooms) {
    room.walls.forEach((wall, wallIndex) => {
      for (const exhibit of wall.exhibits) {
        list.push({ room, wall, wallIndex, exhibit })
      }
    })
  }
  return list
}

export function findExhibit(id: string): ExhibitRef | undefined {
  return getAllExhibits().find((item) => item.exhibit.id === id)
}
