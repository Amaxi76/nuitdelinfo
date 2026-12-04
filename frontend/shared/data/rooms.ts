import roomsData from './rooms.json'

export type ModelKind =
  | 'woodWheel' | 'engine' | 'gearbox' | 'battery'
  | 'discus' | 'halteres' | 'football'
  | 'portraitMbappe' | 'portraitMarchand' | 'sportComputer'
  | 'smartphone' | 'chip' | 'drone'
  | 'cookie' | 'macarons' | 'chocolateBar'
  | 'roulette'
  | 'toilet' | 'paperRoll' | 'faucet'
  | 'cursor' | 'modem' | 'emoji'
  | 'delorean' | 'amphibious' | 'flyingCar' | 'inflatableCar'
  | 'labCookie' | 'shellToilet'

export type FacadeKind = 'sports' | 'tech' | 'automobile' | 'cookie' | 'casino' | 'toilets' | 'memes'
export type StageKind = 'classic' | 'sportGallery'
export type StandKind = 'plinth' | 'platform' | 'pool' | 'paddock' | 'none'

export interface FxConfig {
  lift: number
  float: number
  floatSpeed: number
  spin: number
  hoverScale: number
  halo: number | null
  haloIntensity: number
  shadow: number
  light: number
}

export interface Display {
  stand?: StandKind
  at?: [side: number, depth: number]
  radius?: number
  scale?: number
  fx?: Partial<FxConfig>
}

export interface Exhibit {
  id: string
  name: string
  teaser: string
  description: string
  facts: string[]
  model?: ModelKind
  display?: Display
  action?: 'decathlon-computer'
  car?: CarSheet // shown on the car showroom's TV screen
}

export interface CarSheet {
  maker: string
  line: string
  year: string
  specs: [label: string, value: string][]
}

export interface Wall {
  title: string
  exhibits: Exhibit[]
}

export interface Theme {
  wall: number
  floor: number
  accent: number
  door: number
  light: number
}

export interface Room {
  id: string
  name: string
  intro: string
  facade: FacadeKind
  theme: Theme
  stage?: StageKind
  walls?: [left: Wall, front: Wall, right: Wall]
  arcade?: boolean
  cookieLab?: boolean
  casino?: boolean
  techLab?: boolean // salle 2: holographic carousel of 6 artefacts (app/data/techLab.ts)
  carShowroom?: boolean // walls hold cars only; shown one at a time on a podium
}

export interface ExhibitRef {
  room: Room
  wall: Wall
  wallIndex: number
  exhibit: Exhibit
}

export const museumName = "Nexus Museum"
export const rooms: Room[] = roomsData as Room[]

export function findRoom(id: string): Room | undefined {
  return rooms.find((room) => room.id === id)
}

export function getAllExhibits(): ExhibitRef[] {
  const list: ExhibitRef[] = []
  for (const room of rooms) {
    if (!room.walls) continue
    room.walls.forEach((wall, wallIndex) => {
      for (const exhibit of wall.exhibits) {
        list.push({ room, wall, wallIndex, exhibit })
      }
    })
  }
  return list
}

export function findExhibit(id: string): ExhibitRef | undefined {
  return getAllExhibits().find((item) => item.exhibit.id === id)
}
