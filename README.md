# Nexus Museum

Musée virtuel 3D réalisé pendant la Nuit de l'Info 2026. Un parvis et un temple d'entrée, un hall en galerie, et sept salles thématiques (sport, technologie, automobile, cookies, casino, commodités, arcade), chacune avec sa scène, ses interactions et sa porte de sortie. Un mode terminal permet aussi de visiter le musée avec `curl`.

## Technologies

- [Nuxt 4](https://nuxt.com) (Vue 3, TypeScript, serveur Nitro)
- [three.js](https://threejs.org) 0.187 : rendu PBR, post-traitement (GTAO, bloom, profondeur de champ), chargement GLB
- Vitest pour les tests, ESLint (`@nuxt/eslint`) et `vue-tsc` pour la qualité

## Prérequis

- Node.js 26 (la CI utilise la même version)
- npm (le `package-lock.json` est versionné : installez avec `npm ci`)

## Commandes

Toutes depuis `frontend/` :

| Commande | Rôle |
|---|---|
| `npm ci` | Installation reproductible depuis le lockfile |
| `npm run dev` | Serveur de développement sur http://localhost:3000 |
| `npm run lint` | ESLint |
| `npm run typecheck` | Vérification TypeScript (`nuxt typecheck`) |
| `npm test` | Tests Vitest |
| `npm run test:coverage` | Tests avec couverture (rapport dans `frontend/coverage/`) |
| `npm run build` | Build de production dans `frontend/.output/` |
| `npm run preview` | Sert le build de production |

Déploiement : `npm run build` produit un serveur Node autonome (`node .output/server/index.mjs`). Le livre d'or et les « j'aime » sont stockés dans `frontend/.data/museum-state.json` : prévoyez un volume persistant pour ce dossier.

## Documentation

- [Architecture et conventions](docs/architecture.md) : organisation du code, salles, navigation, ressources 3D, ajout d'une salle ou d'un objet
- [Import de modèles 3D](docs/import-modeles-3d.md) : préparation des fichiers GLB

## CI

`.github/workflows/ci.yml` exécute à chaque push et pull request : `npm ci`, lint, typecheck, tests, build et `npm audit --audit-level=high`. `appeler-tps-challenge.yml` est le contrôle qualité imposé par l'organisation de la Nuit de l'Info.

## Conventions de commit

[Conventional Commits](https://www.conventionalcommits.org/fr/) : `feat:`, `fix:`, `refactor:`, `perf:`, `test:`, `docs:`, `chore:`, `build:`, `ci:`, avec une portée facultative, par exemple `fix(casino): …`.

## Crédits des modèles

Les crédits et licences des modèles externes sont en commentaire à côté de chaque entrée de `frontend/app/data/assets.ts`. Certains modèles sont sous licence non commerciale (CC BY-NC-SA).
