import { classic } from './classic'
import { showroom } from './showroom'

// Interior designs, picked per room with Room.stage. Add one by writing a Stage and listing it here.
export const stages = { classic, showroom }
export type StageKind = keyof typeof stages
