import { classic } from './classic'
import { sportGallery } from './sportGallery'

// Interior designs, picked per room with Room.stage. Add one by writing a Stage and listing it here.
export const stages = { classic, sportGallery }
export type StageKind = keyof typeof stages
