import { museumName } from '../../shared/data/rooms'

// Informations légales centralisées : modifier ici met à jour les mentions légales,
// la politique de confidentialité et le pied de page.

export const legal = {
  siteName: museumName,
  lastUpdate: '4 décembre 2026',
  /** Date de fin d'évaluation du défi, utilisée comme borne des durées de conservation. */
  evaluationEnd: '11 décembre 2026',

  editor: {
    team: 'portail de cookies',
    status: "Équipe d'étudiants participant à la Nuit de l'Info 2026 (défi « Conforme by design »)",
    school: 'INSA Rouen Normandie',
    address: "685 avenue de l'Université – BP 08, 76801 Saint-Étienne-du-Rouvray Cedex, France",
    phone: '+33 (0)2 32 95 97 00',
  },

  publicationDirector: {
    name: 'Romain Leprevost',
    role: "chef d'équipe",
    email: 'romain.leprevost@insa-rouen.fr',
  },

  host: {
    name: 'Cloudflare, Inc.',
    service: 'Cloudflare Workers (exécution du site) et Cloudflare D1 (base de statistiques)',
    form: 'Société de droit américain (Delaware)',
    address: '101 Townsend Street, San Francisco, CA 94107, États-Unis',
    phone: '+1 (650) 319-8930',
    website: 'https://www.cloudflare.com',
    privacy: 'https://www.cloudflare.com/privacypolicy/',
    dpa: 'https://www.cloudflare.com/cloudflare-customer-dpa/',
  },

  licenses: {
    code: { name: 'Licence MIT', url: 'https://opensource.org/license/mit' },
    content: { name: 'Creative Commons BY-NC-SA 4.0', url: 'https://creativecommons.org/licenses/by-nc-sa/4.0/deed.fr' },
  },

  cnil: {
    address: '3 place de Fontenoy, TSA 80715, 75334 Paris Cedex 07',
    complaint: 'https://www.cnil.fr/fr/plaintes',
  },
} as const
