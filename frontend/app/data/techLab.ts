// Salle 2 — Le Laboratoire High-Tech (components/TechLab.vue): 6 artefacts on a holographic carousel.
// Each artefact's 3D object lives in museum/techArtefacts.ts (one builder per id, with its own effects).
// To show your own file instead of a built-in placeholder, add or edit the entry with the same id in
// data/assets.ts, e.g.  'filtre-snapchat': { src: '/models/snap.glb', size: 0.75 }  (front towards +z).
export type ArtefactId = 'hyperdrive' | 'convecteur-temporel' | 'reacteur-arc' | 'thermomix' | 'iphone-6' | 'filtre-snapchat'

export interface TechArtefact {
  id: ArtefactId
  name: string
  teaser: string // shown on hover
  origin: string // époque / origine
  principle: string // principe de fonctionnement
  impact: string // impact culturel
}

export const artefacts: TechArtefact[] = [
  {
    id: 'hyperdrive',
    name: 'Hyperpropulseur',
    teaser: "Moteur hyperespace · Inspiré de Star Wars",
    origin:
      "Saga Star Wars, depuis 1977. Dans la chronologie de la galaxie, la technologie est déjà ancienne : on la trouve aussi bien sur les cargos de contrebande que sur les croiseurs impériaux. Le compartiment exposé ici appartient à un modèle de classe 1, la norme des vaisseaux civils fiables.",
    principle:
      "L'hyperpropulseur fait basculer le vaisseau dans l'hyperespace, une dimension parallèle où la vitesse de la lumière cesse d'être une limite. Le saut n'est jamais improvisé : l'ordinateur de navigation calcule une trajectoire qui évite les étoiles, les planètes et les champs gravitationnels, car croiser une masse en pleine hypervitesse est fatal. Plus la classe est basse, plus le moteur est rapide.",
    impact:
      "Les étoiles qui s'étirent en traits de lumière au moment du saut sont devenues l'image universelle du voyage plus rapide que la lumière, reprise par des générations de films, de jeux et de dessins animés. Le mot « hyperespace » est entré dans le vocabulaire courant pour dire « aller très vite ».",
  },
  {
    id: 'convecteur-temporel',
    name: 'Convecteur temporel',
    teaser: 'Dispositif de voyage dans le temps · Inspiré de Retour vers le futur',
    origin:
      "Film Retour vers le futur, 1985. D'après le récit, le docteur Emmett Brown en a eu la vision le 5 novembre 1955, après avoir glissé en accrochant une horloge dans sa salle de bains. Il lui faudra trente ans pour le construire et l'installer à bord d'une DeLorean DMC-12.",
    principle:
      "Trois tubes lumineux disposés en Y canalisent l'énergie vers un point central. Le dispositif exige 1,21 gigowatt, l'énergie d'un éclair, et ne s'active qu'à 88 miles à l'heure (environ 141 km/h). Le cadran de bord affiche la date de destination, la date présente et celle du dernier départ. Le document flottant reproduit les calculs du docteur : ils restent, à ce jour, invérifiables.",
    impact:
      "Le convecteur est devenu le symbole populaire du voyage dans le temps. Le 21 octobre 2015, date à laquelle les héros arrivent dans le deuxième film, a été célébré dans le monde entier. L'expression « 1,21 gigowatt » se cite encore pour toute dépense d'énergie démesurée.",
  },
  {
    id: 'reacteur-arc',
    name: 'Réacteur Arc',
    teaser: "Source d'énergie miniature · Inspiré d'Iron Man",
    origin:
      "Univers Iron Man, créé en bande dessinée en 1963 et popularisé au cinéma en 2008. Tony Stark en conçoit la version miniature en captivité, dans une grotte, à partir de pièces de récupération, pour maintenir hors de son cœur les éclats d'obus qui le menacent.",
    principle:
      "Un cœur lumineux entouré de bobines concentriques produit une énergie continue, propre et considérable pour sa taille. La première version fonctionne au palladium, qui empoisonne peu à peu son porteur ; Stark la remplace par un nouvel élément qu'il synthétise lui-même. Le réacteur alimente à la fois l'électroaimant qui protège son cœur et l'armure entière.",
    impact:
      "Le disque bleu sur la poitrine est devenu l'une des images les plus reconnaissables du cinéma de super-héros. Il a popularisé l'idée d'une énergie de fusion compacte et donné son nom à d'innombrables lampes, montres et objets de collection.",
  },
  {
    id: 'thermomix',
    name: 'Thermomix Vorwerk 19',
    teaser: 'Assistant culinaire · Révolution technologique annoncée',
    origin:
      "Vorwerk, maison fondée en 1883 à Wuppertal, en Allemagne. Le modèle 19 n'existe pas encore : cet exemplaire est une projection du laboratoire, extrapolée à partir des générations qui ont fait entrer le robot multifonction dans des millions de cuisines.",
    principle:
      "Une seule cuve chauffe, pèse, mixe, pétrit, émulsionne et cuit à la vapeur. Un écran tactile guide l'utilisateur pas à pas : la machine règle elle-même la température, la vitesse et la durée, puis passe à l'étape suivante. Le modèle 19 promettrait en plus d'anticiper les repas de la semaine et de commander les ingrédients manquants.",
    impact:
      "Le robot connecté a transformé la recette en programme et le cuisinier en opérateur. Objet de démonstrations à domicile, de communautés passionnées et de débats enflammés, il est présenté ici, avec tout le sérieux qu'il réclame, comme une révolution technologique majeure.",
  },
  {
    id: 'iphone-6',
    name: 'iPhone 6',
    teaser: 'Relique archéologique de la téléphonie mobile',
    origin:
      "Apple, présenté le 9 septembre 2014. Les spécimens retrouvés de nos jours proviennent pour la plupart de strates de tiroirs de cuisine, souvent accompagnés de câbles dont l'usage s'est perdu. Celui-ci est exposé tel qu'il fut découvert : intact, déchargé, silencieux.",
    principle:
      "Un écran Retina de 4,7 pouces, une puce A8, un lecteur d'empreintes Touch ID et une puce NFC qui inaugure Apple Pay. L'appareil communique par ondes radio avec des antennes relais, se repère par satellite et, selon les témoignages de l'époque, servait aussi à téléphoner.",
    impact:
      "Avec l'iPhone 6 Plus, il est le smartphone le plus vendu de l'histoire d'Apple, à plus de 200 millions d'exemplaires. Il a imposé les grands écrans et le paiement sans contact. Sa finesse a aussi donné naissance au « Bendgate », première grande controverse de téléphones pliés par erreur.",
  },
  {
    id: 'filtre-snapchat',
    name: 'Filtre Snapchat',
    teaser: 'Masque facial en réalité augmentée',
    origin:
      "Snapchat, application lancée en 2011. Les « Lenses » apparaissent en septembre 2015, après le rachat de la start-up Looksery ; le filtre chien, avec ses oreilles et sa langue tirée, devient l'emblème de toute une génération de selfies.",
    principle:
      "La caméra détecte un visage, puis le couvre d'un maillage de points repères (yeux, nez, contour de la bouche) suivi en temps réel, des dizaines de fois par seconde. Des objets 3D sont accrochés à ce maillage et le visage lui-même peut être déformé. Ouvrir la bouche ou lever les sourcils déclenche des animations.",
    impact:
      "Le filtre a fait entrer la réalité augmentée dans la poche de centaines de millions de personnes, bien avant les casques. Il a aussi nourri un débat de société : des chirurgiens ont décrit des patients venant demander à ressembler à leur propre visage filtré.",
  },
]
