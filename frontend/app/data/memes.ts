// Salle 7 — Musée des Mèmes: the 10 cards of the arcade carousel (components/MemeArcade.vue), in carousel order.
//
// To plug in the real files, drop them in public/memes/ and fill the matching field:
//   image: '/memes/images/<id>.webp'   (portrait ~ 5:7; jpg/png/gif/webp all work) — absent: emoji + gradient placeholder
//   sound: '/memes/sons/<id>.mp3'      (mp3/ogg/wav)                                 — absent: silent
//   video: '/memes/<id>.mp4'           replaces both: shown on the front, its soundtrack plays when the card is centred
// Texts marked « à compléter » are drafts: replace them with the final ones.

// Front-side animation, implemented as CSS in MemeArcade.vue (one `.fx-<name>` block each).
export type MemeEffect = 'explosion' | 'football' | 'larry' | 'chairs' | 'cat' | 'answer' | 'jonathan' | 'boules' | 'riner' | 'kirk'

export interface Meme {
  id: string
  title: string // front, stylized
  quote: string // the catchphrase, under the title on the front
  emoji: string // placeholder art until `image` is set
  particle: string // the front effect's particles ('' for none)
  punchline?: string // revealed on the front after a beat
  color: string // card + cabinet RGB lighting while the card is centred
  effect: MemeEffect
  image?: string
  sound?: string
  video?: string
  info: [label: string, value: string][] // back: basic facts
  description: string // back: short explanation
}

export const memes: Meme[] = [
  {
    id: 'macron-explosion',
    video: '/memes/macron_explosion.mp4',
    title: 'Macron Explosion',
    quote: '« Macron, explosion ! »',
    emoji: '💥',
    particle: '🔥',
    color: '#ff5a1f',
    effect: 'explosion',
    info: [['Origine', 'Manifestation des Gilets jaunes'], ['Année', '2018–2019'], ['Format', 'Vidéo, extrait sonore']],
    description: 'Une manifestante interviewée pendant le mouvement des Gilets jaunes lance cette formule devenue culte, reprise en boucle en remix et en réaction. (à compléter)',
  },
  {
    id: 'football-change',
    video: '/memes/1796358026215-kylian-mbappé-x-memes.mp4',
    title: 'Le football il a changé',
    quote: '« Le football il a changé »',
    emoji: '⚽',
    particle: '⚽',
    color: '#21d07a',
    effect: 'football',
    info: [['Personnalité', 'Kylian Mbappé'], ['Domaine', 'Football'], ['Format', 'Extrait d’interview']],
    description: 'Phrase prononcée par Kylian Mbappé, détournée pour commenter toute évolution, du terrain à la vie quotidienne. (à compléter)',
  },
  {
    id: 'larry',
    image: '/memes/Larry_le_Malicieux.webp',
    title: 'Larry',
    quote: '« Larry. »',
    emoji: '🧍',
    particle: '',
    color: '#4f8bff',
    effect: 'larry',
    info: [['Type', 'Personnage'], ['Format', 'Image, réaction'], ['Statut', 'Légende discrète']],
    description: 'Larry, personnage culte du mème du même nom : une présence calme, un regard, et tout est dit. (à compléter)',
  },
  {
    id: 'chaises-caution',
    video: '/memes/1796358082055-attention-les-chaises,-y-a-le-chèque-de-caution-x-memes.mp4',
    title: 'Attention les chaises',
    quote: '« Attention les chaises, il y a le chèque de caution ! »',
    emoji: '🪑',
    particle: '🪑',
    color: '#ffc531',
    effect: 'chairs',
    info: [['Origine', 'Mariage filmé en Afrique'], ['Acteur', 'Le présentateur'], ['Format', 'Vidéo']],
    description: 'Pendant un mariage, le présentateur rappelle à l’ordre les invités qui traversent le champ de la caméra en portant des chaises : la caution est en jeu. (à compléter)',
  },
  {
    id: 'happy-cat',
    video: '/memes/happyhappyhappycat.mp4',
    title: 'Happy Happy Happy Cat',
    quote: 'Happy happy happy…',
    emoji: '😺',
    particle: '✨',
    color: '#ff4fd8',
    effect: 'cat',
    info: [['Type', 'Animal'], ['Format', 'Vidéo bouclée + musique'], ['Usage', 'Joie pure']],
    description: 'Un chat qui sautille sur une musique entêtante : le mème universel du bonheur sans raison. (à compléter)',
  },
  {
    id: '42',
    image: '/memes/Answer_to_Life_42.svg.webp',
    title: '42',
    quote: 'La grande question sur la vie, l’univers et le reste',
    emoji: '42',
    particle: '✦',
    color: '#7c5cff',
    effect: 'answer',
    info: [['Source', 'Le Guide du voyageur galactique'], ['Auteur', 'Douglas Adams'], ['Année', '1979']],
    description: 'Dans le roman de Douglas Adams, le superordinateur Pensées Profondes calcule pendant 7,5 millions d’années la réponse à la grande question… et répond 42.',
  },
  {
    id: 'jonathan',
    video: '/memes/jaunathan.mp4',
    title: 'C’est Jonathan',
    quote: '« Qu’est-ce qui est jaune et qui attend ? »',
    emoji: '🟡',
    punchline: 'C’est Jonathan !',
    particle: '🟡',
    color: '#ffe14d',
    effect: 'jonathan',
    info: [['Type', 'Blague'], ['Auteur', 'Un enfant'], ['Ressort', 'Jaune attend → Jonathan']],
    description: 'Un enfant pose la devinette avec un sérieux absolu, puis livre la chute : « C’est Jonathan ! ». (à compléter)',
  },
  {
    id: 'les-boules',
    video: '/memes/urios.mp4',
    title: 'J’ai les boules',
    quote: '« Demain j’aurai encore les boules, après-demain j’aurai encore encore les boules »',
    emoji: '🏉',
    particle: '🏉',
    color: '#e8334a',
    effect: 'boules',
    info: [['Personnalité', 'Christophe Urios'], ['Domaine', 'Rugby, entraîneur'], ['Format', 'Conférence de presse']],
    description: 'Après une défaite, l’entraîneur de rugby Christophe Urios exprime sa frustration avec une sincérité désarmante, devenue réplique culte. (à compléter)',
  },
  {
    id: 'monde-mechant',
    video: '/memes/teddyriner.mp4',
    title: 'Le monde il est méchant',
    quote: '« Le monde il est méchant »',
    emoji: '🥋',
    particle: '💢',
    color: '#2ad4ff',
    effect: 'riner',
    info: [['Personnalité', 'Teddy Riner'], ['Domaine', 'Judo'], ['Format', 'Extrait d’interview']],
    description: 'Une phrase de Teddy Riner, multiple champion olympique et du monde de judo, reprise pour commenter les injustices petites et grandes. (à compléter)',
  },
  {
    id: 'we-are-charlie-kirk',
    video: '/memes/charliekirk.mp4',
    title: 'We Are Charlie Kirk',
    quote: '« We are Charlie Kirk »',
    emoji: '📼',
    particle: '',
    color: '#c9d2e3',
    effect: 'kirk',
    info: [['Personnalité', 'Charlie Kirk, militant conservateur américain'], ['Année', '2025'], ['Format', 'Chanson, montages vidéo']],
    description: 'Slogan apparu après l’assassinat de Charlie Kirk en septembre 2025, d’abord en hommage puis repris en chanson et en montages. Présenté ici à titre documentaire. (à compléter)',
  },
]
