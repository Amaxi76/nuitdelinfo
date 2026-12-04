import type { AssetConfig } from '~/museum/assets'

// External 3D models, by exhibit id (the `id` in data/rooms.ts). An exhibit listed here shows its file instead of
// its built-in model once loaded; if the file fails to load, the built-in model stays. How to prepare the files:
// docs/import-modeles-3d.md. Example:
//   velo: { src: '/models/velo/velo.glb', size: 1.8, rotation: [0, 90, 0], idle: 'Idle', hover: { clip: 'Hover', glow: 0.3 } },
export const assets: Record<string, AssetConfig> = {
  'voiture-volante': {
    src: '/models/voitures/flying_car.glb',
    size: 4.6, // le fichier est à ~2,3 m ; taille de la voiture volante intégrée
    idle: 'Idle',
    hover: { clip: 'hover', glow: 0.25, glowColor: 0x5fd8ff },
  },
  'mclaren-mp4-21': {
    src: '/models/voitures/2006-mclaren-mp421/source/F1_2006_early_mclaren.glb', // textures incluses dans le .glb
    size: 4.65, // longueur réelle ; le fichier est déjà à l'échelle
    hover: { glow: 0.15 },
  },
  amphibie: {
    src: '/models/voitures/Amphicar_770_Blue_Top_Up.glb',
    size: 4.33, // longueur réelle de l'Amphicar 770
    hover: { glow: 0.12 },
  },
  'supra-gr': {
    src: '/models/voitures/toyota_gr_supra.glb',
    size: 4.38, // longueur réelle de la GR Supra A90
    hover: { glow: 0.12 },
  },
  delorean: {
    src: '/models/voitures/1981_dmc_delorean.glb', // Ddiaz Design (Sketchfab), CC BY-NC-SA 4.0 : crédit obligatoire, pas d'usage commercial
    size: 5.2, // 4,2 m en vrai ; agrandie pour tenir son plateau à côté des autres voitures
    hover: { glow: 0.12 },
  },
  // Salle 2 — Laboratoire High-Tech (data/techLab.ts). size = largest dimension, same as the built-in placeholders.
  hyperdrive: { src: '/models/spatio_temporal_hyperdrive_compartment.glb', size: 0.75 },
  thermomix: { src: '/models/thermomix_tm7.glb', size: 0.75 },
  'iphone-6': { src: '/models/iphone6.glb', size: 0.75 },
  'reacteur-arc': { src: '/models/reactor_arc.glb', size: 0.75, rotation: [90, 0, 0] }, // the file lies flat
}
