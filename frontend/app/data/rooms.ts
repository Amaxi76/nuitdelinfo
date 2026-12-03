import type { ModelKind } from '~/museum/models'

export interface Exhibit {
  id: string
  name: string
  teaser: string // shown on hover
  description: string // shown on click
  facts: string[]
  model: ModelKind
}

export interface Wall {
  title: string
  exhibits: Exhibit[]
}

// Colours are three.js hex numbers; the door, the hall preview and the room decor all read them.
export interface Theme {
  icon: string
  wall: number
  floor: number
  accent: number // frieze, pediment, door inlay, highlight
  door: number
  light: number
}

// A room has 3 exhibit walls (left, front, right) and the exit door behind the visitor.
export interface Room {
  id: string
  name: string
  intro: string
  theme: Theme
  walls: [left: Wall, front: Wall, right: Wall]
}

export const museumName = "Musée de l'Agora"

// Order here = order of the doors in the hall carousel. Add a room by appending an entry.
export const rooms: Room[] = [
  {
    id: 'automobile',
    name: "Salle de l'automobile",
    intro: "Un siècle d'histoire de la voiture, des pionniers à l'électrique.",
    theme: { icon: '🚗', wall: 0xd6d2ca, floor: 0x3a3a3a, accent: 0xc0392b, door: 0x2b2b2b, light: 0xfff1dd },
    walls: [
      {
        title: 'Les pionniers',
        exhibits: [
          {
            id: 'model-t',
            name: 'Ford Model T',
            teaser: 'La voiture qui a motorisé le monde (1908)',
            description:
              "Surnommée « Tin Lizzie », la Ford T est la première voiture produite en très grande série. Grâce à la chaîne de montage mobile introduite en 1913, son prix a fortement baissé, la rendant accessible à la classe moyenne américaine.",
            facts: ['Produite de 1908 à 1927', 'Plus de 15 millions d’exemplaires', 'Moteur 4 cylindres de 20 ch', 'Chaîne de montage mobile dès 1913'],
            model: 'vintageCar',
          },
          {
            id: 'wood-wheel',
            name: 'Roue à rayons en bois',
            teaser: "Héritée des calèches, la roue des premières automobiles",
            description:
              "Les premières automobiles reprenaient les roues « d'artillerie » en bois des voitures à chevaux. Le pneumatique démontable, popularisé par les frères Michelin, a transformé le confort et la fiabilité de l'automobile.",
            facts: ['Rayons en bois cerclés de métal', 'Pneu gonflable pour vélo : Dunlop, 1888', 'Pneu automobile Michelin : Paris–Bordeaux 1895'],
            model: 'woodWheel',
          },
        ],
      },
      {
        title: 'Sous le capot',
        exhibits: [
          {
            id: 'engine',
            name: 'Moteur 4 temps',
            teaser: 'Admission, compression, combustion, échappement',
            description:
              "Le moteur à combustion interne à quatre temps transforme l'explosion d'un mélange air-carburant en mouvement. Les pistons montent et descendent et font tourner le vilebrequin, qui entraîne les roues.",
            facts: ['Cycle décrit par Beau de Rochas en 1862', 'Premier moteur fonctionnel : Nikolaus Otto, 1876', 'Pistons 1 et 4 bougent ensemble, 2 et 3 en opposition'],
            model: 'engine',
          },
          {
            id: 'gearbox',
            name: 'Engrenages de boîte de vitesses',
            teaser: 'Changer le rapport entre moteur et roues',
            description:
              "Une boîte de vitesses combine des engrenages de tailles différentes : un petit pignon entraîné par une grande roue tourne plus vite, et inversement. On adapte ainsi la force et la vitesse aux conditions de route.",
            facts: ['Système Panhard & Levassor, 1891', 'Synchroniseurs : Cadillac, 1928', 'Ici, rapport 16 dents / 10 dents = 1,6'],
            model: 'gearbox',
          },
        ],
      },
      {
        title: "L'ère électrique",
        exhibits: [
          {
            id: 'electric-car',
            name: 'Voiture électrique',
            teaser: 'Silencieuse, sans émissions à l’usage',
            description:
              "La voiture électrique n'est pas nouvelle : en 1899, « La Jamais Contente » de Camille Jenatzy est la première voiture à dépasser 100 km/h. Elle revient en force au XXIe siècle grâce aux progrès des batteries.",
            facts: ['La Jamais Contente : 105,88 km/h en 1899', 'Moteur électrique : couple maximal dès l’arrêt', 'Freinage régénératif : récupère de l’énergie'],
            model: 'electricCar',
          },
          {
            id: 'battery',
            name: 'Batterie lithium-ion',
            teaser: 'Le réservoir d’énergie des voitures modernes',
            description:
              "Une batterie de voiture électrique assemble des centaines ou milliers de cellules lithium-ion. Les ions lithium circulent entre deux électrodes lors de la charge et de la décharge.",
            facts: ['Commercialisée par Sony en 1991', 'Prix Nobel de chimie 2019 : Goodenough, Whittingham, Yoshino', 'Cellules regroupées en modules, puis en pack'],
            model: 'battery',
          },
        ],
      },
    ],
  },
  {
    id: 'histoire-naturelle',
    name: "Salle d'histoire naturelle",
    intro: 'Fossiles, minéraux et pierres venues de l’espace : la Terre racontée par ses roches.',
    theme: { icon: '🦴', wall: 0xcdbf98, floor: 0x5e4a31, accent: 0x2e7d32, door: 0x5d4027, light: 0xffe6bd },
    walls: [
      {
        title: 'Les fossiles',
        exhibits: [
          {
            id: 'ammonite',
            name: 'Ammonite',
            teaser: 'Un mollusque marin à coquille spiralée',
            description:
              "Les ammonites sont des céphalopodes marins, cousins des pieuvres et des calmars. Leur coquille enroulée est divisée en loges remplies de gaz qui leur servaient à flotter. Très répandues, elles servent aux géologues à dater les roches.",
            facts: ['Apparues il y a environ 400 millions d’années', 'Disparues il y a 66 millions d’années, avec les dinosaures', 'Coquille cloisonnée en loges'],
            model: 'ammonite',
          },
        ],
      },
      {
        title: 'Les minéraux',
        exhibits: [
          {
            id: 'amethyst',
            name: 'Améthyste',
            teaser: 'Le quartz violet',
            description:
              "L'améthyste est une variété de quartz. Sa couleur violette vient de traces de fer et de la radioactivité naturelle des roches. Elle se forme souvent dans des géodes, des cavités tapissées de cristaux.",
            facts: ['Formule du quartz : SiO₂', 'Dureté 7 sur l’échelle de Mohs', 'Cristaux à six faces'],
            model: 'crystal',
          },
        ],
      },
      {
        title: 'Venues du ciel',
        exhibits: [
          {
            id: 'meteorite',
            name: 'Météorite ferreuse',
            teaser: 'Un fragment du cœur d’un astéroïde',
            description:
              "Les météorites ferreuses sont faites d'un alliage de fer et de nickel, issu du noyau d'anciens astéroïdes. Une fois coupées et polies, elles révèlent des motifs cristallins appelés figures de Widmanstätten.",
            facts: ['Alliage fer-nickel', 'Figures de Widmanstätten', 'Plus grosse connue : Hoba (Namibie), environ 60 tonnes'],
            model: 'meteorite',
          },
        ],
      },
    ],
  },
  {
    id: 'grece-antique',
    name: 'Salle de la Grèce antique',
    intro: "Céramiques, temples et monnaies de l'Athènes classique.",
    theme: { icon: '🏺', wall: 0x9e3d22, floor: 0xe6dcc6, accent: 0xd4a017, door: 0x1c1c1c, light: 0xfff4e0 },
    walls: [
      {
        title: 'La céramique',
        exhibits: [
          {
            id: 'amphora',
            name: 'Amphore',
            teaser: 'Le conteneur à tout faire de l’Antiquité',
            description:
              "L'amphore est un grand vase à deux anses qui servait à transporter et conserver le vin, l'huile ou les céréales. Les plus belles étaient peintes de scènes mythologiques, d'abord en figures noires, puis en figures rouges.",
            facts: ['Deux anses pour le transport', 'Figures noires : VIIe–VIe siècle av. J.-C.', 'Figures rouges : à partir de 530 av. J.-C. environ'],
            model: 'amphora',
          },
        ],
      },
      {
        title: "L'architecture",
        exhibits: [
          {
            id: 'doric-column',
            name: 'Colonne dorique',
            teaser: 'Le plus sobre des trois ordres grecs',
            description:
              "Les Grecs ont défini trois ordres d'architecture : dorique, ionique et corinthien. L'ordre dorique, sans base et à chapiteau simple, est celui du Parthénon. Les cannelures verticales accrochent la lumière et allègent la colonne.",
            facts: ['Ordres : dorique, ionique, corinthien', 'Parthénon : construit de 447 à 432 av. J.-C.', 'Colonne dorique : généralement 20 cannelures'],
            model: 'column',
          },
        ],
      },
      {
        title: 'Les monnaies',
        exhibits: [
          {
            id: 'tetradrachm',
            name: 'Tétradrachme athénien',
            teaser: 'La « chouette » d’Athènes',
            description:
              "Le tétradrachme valait quatre drachmes. Frappé dans l'argent des mines du Laurion, il portait le profil d'Athéna d'un côté et sa chouette de l'autre. Il circulait dans tout le monde méditerranéen.",
            facts: ['Valeur : 4 drachmes', 'Environ 17 g d’argent', 'Chouette d’Athéna au revers'],
            model: 'coin',
          },
        ],
      },
    ],
  },
]
