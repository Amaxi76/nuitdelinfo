# Import de modèles 3D externes

Ce guide explique comment préparer et transmettre les fichiers 3D des objets exposés. Une fois branché, un fichier remplace le modèle intégré de l'objet. Si le fichier ne se charge pas, le modèle intégré reste affiché et un avertissement apparaît dans la console.

## 1. Formats

| Format | Statut | Remarques |
|---|---|---|
| **GLB** (glTF 2.0 binaire) | **recommandé** | Un seul fichier qui embarque la géométrie, les matériaux PBR, les textures et les animations. |
| glTF 2.0 (`.gltf` + `.bin` + textures) | accepté | Tous les fichiers doivent rester dans le même dossier. |
| FBX | accepté, déconseillé | Matériaux souvent mal convertis et plus lourd. Préférez un export GLB depuis Blender. |
| OBJ, STL, USDZ, BLEND | refusé | Convertissez-les d'abord en GLB, par exemple avec Blender (Fichier > Exporter > glTF 2.0). |

Compression :
- La compression **Meshopt** est prise en charge (`gltfpack -cc` ou `gltf-transform meshopt`).
- **Draco** n'est pas activé.
- Les textures **KTX2 / Basis** ne sont pas prises en charge : utilisez JPG, PNG ou WebP.

## 2. Modélisation

- **Unité** : 1 unité = 1 mètre. Modélisez à l'échelle réelle. La taille d'affichage peut ensuite être forcée avec `size`.
- **Axes** : Y vers le haut. La face « avant » de l'objet regarde vers **+Z**, c'est-à-dire vers le visiteur. L'export glTF de Blender convertit automatiquement Z-up en Y-up.
- **Origine** : sans importance. L'objet est recentré automatiquement et sa base est posée sur le socle.
- **Transformations appliquées** : dans Blender, faites Ctrl+A > Toutes les transformations avant l'export.
- **Normales** : orientées vers l'extérieur. Évitez les faces doubles.
- **Pas de** caméras, lumières, sol ni socle dans le fichier. Le musée fournit déjà la mise en scène.

## 3. Matériaux et textures

- Utilisez des matériaux **PBR Metallic/Roughness** (le shader Principled BSDF de Blender).
- Textures possibles :
  - Base Color (sRGB) ;
  - Metallic/Roughness (canal B = métal, canal G = rugosité) ;
  - Normal (OpenGL, Y+) ;
  - Occlusion ;
  - Emissive.
- **Résolution maximale** : 2048 × 2048 pour les objets principaux (véhicules), 1024 × 1024 pour les petits objets. Utilisez des puissances de 2.
- Utilisez JPG pour les couleurs et WebP ou PNG pour les cartes qui demandent de la précision (normales).
- Les parties lumineuses (phares, écrans) passent par la texture ou la couleur Emissive, avec une intensité ≤ 1. Au-delà, l'éclairage du musée produit un halo.
- Pour le verre, utilisez de l'alpha « Blend » avec une opacité de 0,2 à 0,4. Évitez la transmission, qui coûte cher.

## 4. Animations

Les animations sont des clips glTF (Actions dans Blender, exportées avec l'option « Animation »). Les noms sont libres, mais il faut les communiquer. Convention conseillée :

| Nom du clip | Rôle |
|---|---|
| `Idle` | Boucle jouée en permanence (ventilateur, LED, respiration…). Elle doit boucler sans à-coup. |
| `Hover` | Joué une fois au survol. Il est rejoué **à l'envers** quand la souris quitte l'objet, ce qui ramène l'objet à son état initial. Durée conseillée : 0,5 à 1,5 s. La première image doit correspondre à la pose de repos. |

- Animez des **objets ou des os** (portières, capot, roues). Les shape keys sont aussi acceptées.
- Cadence : 30 ou 60 images par seconde. Pensez à « Bake » les contraintes avant l'export.

Animations gérées par le musée, sans rien à fournir :
- la rotation lente sur le socle ;
- le grossissement au survol ;
- la lévitation ;
- la lueur au survol (couleur et intensité réglables).

## 5. Budgets

| Type d'objet | Triangles max | Poids max du fichier |
|---|---|---|
| Véhicule ou grand objet | 150 000 | 15 Mo |
| Petit objet (socle) | 30 000 | 4 Mo |
| Total d'une salle | 600 000 | 40 Mo |

Au-delà, réduisez le maillage avec Decimate dans Blender ou avec `gltfpack -si 0.5`, puis compressez avec Meshopt.

## 6. Organisation et nommage

```
frontend/public/models/
  velo/                 ← identifiant de l'objet (champ `id` dans data/rooms.ts)
    velo.glb
  chaussettes/
    chaussettes.glb
  supra-gr/
    supra-gr.gltf
    supra-gr.bin
    textures/…
```

- Noms en **minuscules**, sans accents ni espaces : utilisez le tiret. Exemple : `voiture-volante.glb`.
- Un dossier par objet, nommé d'après l'identifiant de l'objet.
- Avec chaque fichier, transmettez :
  - l'identifiant de l'objet visé, ou les textes d'un nouvel objet : nom, accroche, description, faits ;
  - les noms des clips d'animation ;
  - la taille réelle souhaitée en mètres ;
  - les crédits et la licence du modèle.

## 7. Branchement dans le code

Une ligne par objet dans `frontend/app/data/assets.ts` :

```ts
export const assets: Record<string, AssetConfig> = {
  velo: {
    src: '/models/velo/velo.glb',
    size: 1.8,               // plus grande dimension, en mètres (facultatif)
    scale: 1,                // facteur supplémentaire (facultatif)
    rotation: [0, 90, 0],    // degrés, pour tourner l'avant vers le visiteur (facultatif)
    offset: [0, 0.05, 0],    // décalage en mètres après centrage (facultatif)
    idle: 'Idle',            // clip en boucle (facultatif)
    hover: { clip: 'Hover', glow: 0.3, glowColor: 0x66ccff }, // survol (tout est facultatif)
  },
}
```

Placement, socle, rotation, lévitation et grossissement au survol se règlent comme pour les autres objets, dans `display` de l'objet (`data/rooms.ts`).

Un nouvel objet sans modèle intégré peut omettre le champ `model`. Rien ne s'affiche alors tant que le fichier n'est pas chargé : aucun modèle de remplacement n'est inventé.

## 8. Vérification avant envoi

- Le fichier s'ouvre sans erreur sur https://gltf-viewer.donmccurdy.com. Les animations apparaissent dans la liste avec les bons noms.
- L'objet est à la bonne échelle, posé à plat et orienté face à +Z.
- Le nombre de triangles et le poids respectent le budget.
