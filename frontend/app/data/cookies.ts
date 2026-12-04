import type { ModelKind } from '~/museum/models'

// Salle 4 — Le Laboratoire des Cookies (components/CookieLab.vue): 5 cookies on 3 walls, one shared 3D model.
// The model: `cookieModel.model` is the built-in placeholder (museum/models.ts, labCookie). To show your own file
// on all 5 stands, add an entry keyed 'cookie-lab' in data/assets.ts, e.g.
//   'cookie-lab': { src: '/models/cookies/cookie.glb', size: 1.1 },
// with the cookie standing up, its front face towards +z (use `rotation` otherwise). The description plate is
// fitted to the back of whatever model is shown.
export const cookieModel = { id: 'cookie-lab', model: 'labCookie' as ModelKind }

export interface LabCookie {
  id: string
  name: string
  teaser: string // shown on hover
  description: string // written on the back of the cookie
  wall: 0 | 1 | 2 // left, front, right
  big?: boolean // large-format centrepiece
}

export const cookieWalls = ['Les cookies numériques', 'La relique originelle', 'La physique pâtissière'] as const

export const cookies: LabCookie[] = [
  {
    id: 'cookie-rgpd',
    name: 'Cookie RGPD',
    teaser: 'Conditions générales de dégustation applicables',
    wall: 0,
    description:
      "Article 1 : en approchant vos dents de ce biscuit, vous reconnaissez avoir lu, compris et accepté ses 147 pages de Conditions Générales de Dégustation. Article 2 : chaque pépite collecte des données strictement nécessaires (votre goût pour le chocolat) et d'autres beaucoup moins (tout le reste). Article 3 : vous disposez d'un droit d'accès, de rectification et d'émiettement, à exercer par courrier recommandé auprès du Délégué à la Protection des Biscuits. Article 4 : le refus est possible, mais le bouton est imprimé en pépite blanche sur pâte blanche.",
  },
  {
    id: 'createur-portail',
    name: 'Le créateur du portail de cookies',
    teaser: "L'inventeur de la bannière que personne ne lit",
    wall: 0,
    description:
      "Le professeur Anatole Bannière rêvait d'un Internet poli, où chaque site demanderait la permission avant d'offrir un cookie. Il inventa la bannière de consentement, puis le bouton « Tout accepter », puis le lien « Paramétrer » caché sous trois menus. Un soir, pressé, il cliqua lui-même sur « Tout accepter » sans lire : il fut aspiré dans une boucle infinie de cookies numériques. Il est conservé ici, quelque part entre deux pépites, et réapparaît à chaque fois que vous videz votre cache.",
  },
  {
    id: 'recette-originale',
    name: 'La recette originale du cookie',
    teaser: 'Le manuscrit sacré de la pâtisserie',
    wall: 1,
    big: true,
    description:
      "Folio premier : prendre une mole de beurre, y verser du sucre jusqu'à ce que la conscience le juge raisonnable, puis doubler. Incorporer la farine, (C₆H₁₀O₅)ₙ, et trois œufs pondus un mardi. Les pépites seront réparties par un alchimiste, jamais plus de sept par bouchée, sous peine de transmutation en brownie. Cuire à 180 °C exactement le temps qu'il faut. Retrouvé scellé dans une boîte en fer blanc, ce parchemin est conservé à hygrométrie contrôlée : une seule miette pourrait réécrire l'histoire de la pâtisserie.",
  },
  {
    id: 'cookiemaker-3000',
    name: 'Le Cookiemaker 3000',
    teaser: '299 792 458 cookies par seconde',
    wall: 2,
    description:
      "Premier biscuit sorti du Cookiemaker 3000, machine industrielle capable de produire 299 792 458 cookies par seconde. Son secret : la thermodynamique pâtissière, selon laquelle l'entropie d'une cuisine tend toujours vers un maximum de miettes. Le prototype fut arrêté le jour où il dépassa la vitesse de la lumière : les cookies arrivaient dans l'assiette avant d'avoir été commandés. Cuit en 0,3 microseconde, ce spécimen est encore légèrement relativiste : observé de près, il paraît plus court et plus croustillant.",
  },
  {
    id: 'space-cookie',
    name: 'Space Cookie',
    teaser: 'Artefact cosmique en lévitation permanente',
    wall: 2,
    description:
      "Tombé dans un champ de la Beauce, cet artefact viendrait de la galaxie du Grand Cookie, à douze millions d'années-lumière. Il défie la gravité (d'où sa lévitation permanente), ne refroidit jamais et change de goût selon la personne qui le regarde. Ses pépites dessinent une carte stellaire que personne n'a encore su lire. Une agence spatiale a demandé à l'emprunter ; le musée a refusé, de peur qu'il soit mangé en orbite. Ne tentez pas de le croquer : il pourrait vous croquer en premier.",
  },
]
