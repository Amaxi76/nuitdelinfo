# Architecture

## Arborescence (`frontend/`)

| Dossier | Contenu |
|---|---|
| `app/pages/` | Routes : `index.vue` (parvis et temple), `hall.vue` (galerie des devantures), `salle/[id].vue` (choisit la salle) |
| `app/components/` | Une salle par composant (`MuseumRoom`, `CarShowroom`, `TechLab`, `CookieLab`, `CasinoRoom`, `ToiletRoom`, `MemeArcade`), l'interface Decathlon et les contrôles partagés (`NavChevrons`) |
| `app/composables/useScene.ts` | Socle three.js commun : renderer, ombres, environnement, post-traitement, redimensionnement, boucle de rendu, libération des ressources, et `pickAt` pour le clic 3D |
| `app/museum/` | Construction des scènes, sans Vue : façades du hall (`facades.ts`), scènes de salle (`*Scene.ts`), décors des salles génériques (`stages/`), modèles intégrés (`models.ts`, `vehicles.ts`), matériaux, éclairage (`lighting.ts`), chargement des fichiers (`assets.ts`) |
| `app/data/` | Contenu propre au client : modèles externes par objet (`assets.ts`), mèmes, cookies, casino, labo tech |
| `shared/data/` | Contenu partagé client et serveur : `rooms.json` (salles, murs, objets, textes) et ses types (`rooms.ts`) |
| `server/` | API Nitro : état du musée (likes, livre d'or), statistiques d'audience (D1), catalogue Decathlon et proxy d'images, middleware du mode terminal (`curl`) |
| `public/` | Fichiers servis tels quels : `models/` (GLB), `memes/` (vidéos, images), `textures/` |
| `tests/` | Tests Vitest (environnement Node, canvas simulé dans `setup.ts`) |

Le dossier `models/` à la racine du dépôt contient les fichiers sources (FBX, archives) qui ne sont pas servis.

## Parcours et navigation

1. `index.vue` : le temple. Cliquer sur l'entrée mène au hall.
2. `hall.vue` : les façades sont alignées le long d'un couloir. Les chevrons (`NavChevrons`) passent d'une façade à l'autre, cliquer sur la porte entre dans la salle. `?salle=<id>` replace le visiteur devant une façade au retour.
3. `salle/[id].vue` choisit le composant de la salle d'après les drapeaux de `rooms.json` (`carShowroom`, `arcade`, `cookieLab`, `techLab`, `casino`, ou `walls` pour une salle générique).
4. Chaque salle émet `exit` une fois sa porte ouverte, et la page revient au hall.

Dans une salle, les vues sont des orientations de caméra fixes, généralement quatre murs. Les chevrons et les flèches ← → tournent d'une vue à l'autre, et la porte de sortie est l'une de ces vues.

## Rendu

Toutes les scènes passent par `useScene(host, setup)`. `setup` construit la scène et renvoie la fonction appelée à chaque image. `useScene` gère le reste : ombres figées pour les objets statiques (`userData.dynamic` / `dynamicShadow` pour ce qui bouge, `noCast` pour les coques vues de l'intérieur), post-traitement, et libération au démontage (géométries, composer, renderer, puis `forceContextLoss`). Les réglages de lumière et d'étalonnage sont centralisés dans `app/museum/lighting.ts`.

Le clic 3D se fait avec `pickAt(event, camera, objets)`, qui renvoie le `userData.pick` de l'objet le plus proche.

## Ressources 3D

- Chaque objet de `rooms.json` a un modèle intégré, construit par le code dans `models.ts`.
- `app/data/assets.ts` associe un identifiant d'objet à un fichier (`src`, `size`, `rotation`, animations `idle`/`hover`, lueur au survol). Une fois chargé, le fichier remplace le modèle intégré. En cas d'échec, le modèle intégré reste affiché et un avertissement `[assets]` apparaît dans la console.
- Formats : GLB recommandé, Meshopt pris en charge, pas de Draco ni de KTX2. Voir [import-modeles-3d.md](import-modeles-3d.md).
- Les fichiers ne sont pas mis en cache entre deux visites d'une salle : chaque entrée recharge et reparse les GLB (voir la dette technique).

## Ajouter une salle

1. Ajoutez une entrée dans `shared/data/rooms.json` : `id`, `name`, `intro`, `facade`, `theme`, et soit `walls` (salle générique), soit un drapeau de salle spécifique.
2. Façade du hall : réutilisez un `facade` existant, ou ajoutez une fonction dans `app/museum/facades.ts` et son nom dans `FacadeKind`.
3. Salle générique : `MuseumRoom` dispose les objets des murs sur des socles. Le décor se choisit avec `stage` (`classic` ou `sportGallery`, voir `app/museum/stages/`). Pour un nouveau décor, écrivez un `Stage` et ajoutez-le à `stages/index.ts`.
4. Salle spécifique : créez un composant dans `app/components/` qui utilise `useScene` et `NavChevrons` et émet `exit`, puis ajoutez son drapeau dans `salle/[id].vue`.
5. Ajoutez un test dans `tests/` qui construit la scène (voir `special-scenes.test.ts`).

## Ajouter un objet 3D

1. Ajoutez l'objet dans le mur voulu de `rooms.json`, avec son `model` intégré (un `ModelKind`).
2. Pour un fichier externe, déposez le GLB dans `public/models/…` et ajoutez une entrée dans `app/data/assets.ts`, en mettant la licence en commentaire.
3. Vérifiez dans le navigateur qu'aucun avertissement `[assets]` n'apparaît.

## Conventions

- Composants Vue en PascalCase (`CarShowroom.vue`), modules TypeScript en camelCase (`carShowroomScene.ts`).
- Les scènes (`app/museum/`) ne dépendent pas de Vue : elles construisent des `THREE.Object3D` et exposent `update(t, dt)`, ce qui les rend testables sous Node.
- Les types partagés entre composants vont dans `shared/types/`. Un `<script setup>` ne peut rien exporter.
- Les commentaires expliquent le pourquoi. Les textes visibles sont en français.
- Avant de pousser : `npm run lint && npm run typecheck && npm test`.

## Dette technique connue

- Le livre d'or et les « j'aime » (`server/utils/museumState.ts`) sont persistés par fichier, ce qui ne fonctionne pas sur Workers. Il faudrait les passer sur D1, comme `server/utils/audience.ts`.
- Les GLB ne sont pas mis en cache entre deux visites d'une salle, et aucun n'est compressé en Meshopt.
- `public/models/spatio_temporal_hyperdrive_compartment.glb` utilise `KHR_materials_pbrSpecularGlossiness`, que three.js ne gère plus. Il faut le convertir : `npx @gltf-transform/cli metalrough <entrée> <sortie>`.
- Le livre d'or n'a pas de limite de fréquence (il est plafonné à 50 entrées).
