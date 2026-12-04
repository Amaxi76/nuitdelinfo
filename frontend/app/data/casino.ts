// Salle 5 — Casino: texts of the gold plaques (components/CasinoRoom.vue).

export interface Plaque {
  ref: string
  name: string
  teaser: string
  sections: { title: string; paragraphs: string[] }[]
}

export const legend: Plaque = {
  ref: 'Mur 1 · Légende orale, transmise de croupier en croupier',
  name: 'Le Vieil Homme du Sabot',
  teaser: 'Nul ne connaît son nom. Tous connaissent ses jetons.',
  sections: [
    {
      title: 'Les origines',
      paragraphs: [
        "On raconte qu'il entra au casino un mardi de 1957 « pour cinq minutes, le temps de faire de la monnaie ». Il n'en est jamais ressorti. Le parking lui facture toujours son stationnement, à la minute.",
        "Certains affirment qu'il est né à la table de blackjack, d'autres qu'il en est le pied central. Lui se contente de répondre, d'une voix grave : « Carte. »",
      ],
    },
    {
      title: 'Les nuits légendaires',
      paragraphs: [
        "La nuit du Grand Sabot (1974) : quarante-sept blackjacks d'affilée. Trois croupiers démissionnèrent, un quatrième entra au monastère. Le mot « chance » fut retiré du dictionnaire local pendant six mois.",
        "La nuit de l'As Perdu (1988) : un As de pique disparut du sabot. On le retrouva le lendemain dans sa barbe, où il vivait paisiblement avec deux jetons de 500 et une cacahuète.",
        "La nuit du Compte Infini (2003) : il compta les cartes si loin que le compte réel dépassa le nombre de cartes existant dans l'univers. Les mathématiciens étudient encore ses notes, écrites au dos d'un ticket de vestiaire.",
      ],
    },
    {
      title: 'Ce que la légende ne dit pas',
      paragraphs: [
        "La légende oublie toujours de préciser combien il a perdu pendant toutes les autres nuits. Car au jeu, sur la durée, l'espérance mathématique finit toujours par gagner : c'est elle, la vraie propriétaire du casino.",
        "Le musée rappelle que le jeu peut devenir une addiction. En cas de besoin : Joueurs Info Service, 09 74 75 13 13 (appel non surtaxé).",
      ],
    },
  ],
}

export const artefacts: Plaque = {
  ref: 'Mur 3 · Vitrine des reliques de la chance',
  name: 'Les Artefacts de la Chance',
  teaser: 'Deux objets que les joueurs du monde entier rêvent de toucher. Ne pas taper sur la vitre.',
  sections: [
    {
      title: 'La carte Black Lotus',
      paragraphs: [
        "Imprimée en 1993 dans la toute première édition du jeu de cartes Magic: The Gathering, la Black Lotus est devenue la carte la plus célèbre de son histoire. En la sacrifiant, son propriétaire gagne trois manas d'un coup : un avantage si démesuré qu'elle fut rapidement bannie ou restreinte dans la plupart des formats.",
        "Rare dès sa sortie, elle figure sur la « liste réservée » des cartes que l'éditeur s'est engagé à ne jamais réimprimer. Des exemplaires en parfait état se sont vendus plusieurs centaines de milliers de dollars aux enchères, faisant d'elle l'un des morceaux de carton les plus chers du monde.",
      ],
    },
    {
      title: 'Le Dé Holographique',
      paragraphs: [
        "Un dé à vingt faces taillé, dit-on, dans un éclat de néon figé. Les joueurs de jeux de rôle le tiennent pour capable de plier le destin de celui qui le lance : un 20 ouvre toutes les portes, un 1 referme même celles qui étaient ouvertes.",
        "En réalité, chaque face a exactement une chance sur vingt de sortir, à chaque lancer, quoi qu'il soit arrivé avant. Le dé n'a pas de mémoire : c'est toute la leçon du hasard. Cliquez sur la vitrine pour le lancer.",
      ],
    },
  ],
}

// What the holographic d20 says, from its worst face to its best.
export function prophecy(n: number) {
  if (n === 20) return 'Coup critique ! Le destin s’incline devant vous… pour cette fois.'
  if (n === 1) return 'Échec critique. Même le Vieil Homme a détourné le regard.'
  if (n >= 15) return 'Les astres sont favorables. Le hasard, lui, reste indifférent.'
  if (n >= 8) return 'Un destin ordinaire : ni ruine, ni fortune. La maison garde son avantage.'
  return 'Mauvais présage. Rappelez-vous : le dé n’a aucune mémoire, le prochain lancer repart de zéro.'
}
