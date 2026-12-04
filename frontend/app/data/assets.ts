import type { AssetConfig } from '~/museum/assets'

// External 3D models, by exhibit id (the `id` in data/rooms.ts). An exhibit listed here shows its file instead of
// its built-in model once loaded; if the file fails to load, the built-in model stays. How to prepare the files:
// docs/import-modeles-3d.md. Example:
//   velo: { src: '/models/velo/velo.glb', size: 1.8, rotation: [0, 90, 0], idle: 'Idle', hover: { clip: 'Hover', glow: 0.3 } },
export const assets: Record<string, AssetConfig> = {}
