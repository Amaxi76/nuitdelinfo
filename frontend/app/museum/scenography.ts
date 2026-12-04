import * as THREE from 'three'
import type { Room } from '~/data/rooms'
import { sign, type SignStyle } from './architecture'
import { drawnTex } from './materials'

// How one object is presented. Every value is a starting point, tuned per room (Stage.fx) or per exhibit (display.fx).
export interface Fx {
  lift: number // gap between the stand top and the object's base (levitation), metres
  float: number // vertical bob amplitude, metres
  floatSpeed: number // bob speed, rad/s
  spin: number // turntable speed, rad/s; 0 = still
  hoverScale: number // scale while hovered or selected
  halo: number | null // colour of the light pool under the object; null = none
  haloIntensity: number
  shadow: number // opacity of the soft contact shadow; 0 = none
  light: number // intensity of the object's spotlight
}

export const FX = {
  // The original look: marble pedestal, slow spin, gentle float.
  classic: { lift: 0.05, float: 0.05, floatSpeed: 1.5, spin: 0.5, hoverScale: 1.15, halo: null, haloIntensity: 0, shadow: 0, light: 18 },
  // Small object levitating above a lit plinth.
  object: { lift: 0.32, float: 0.03, floatSpeed: 1.2, spin: 0.35, hoverScale: 1.08, halo: 0xcfe6ff, haloIntensity: 0.35, shadow: 0.5, light: 26 },
  // Vehicle on a large platform: barely lifted, slow turntable.
  vehicle: { lift: 0.06, float: 0.012, floatSpeed: 0.8, spin: 0.12, hoverScale: 1.02, halo: 0xe8f0ff, haloIntensity: 0.22, shadow: 0.65, light: 90 },
} satisfies Record<string, Fx>

export type StandKind = 'plinth' | 'platform' | 'pool' | 'paddock' | 'none'

// Where and how an exhibit sits. All optional: without it the room lays objects out in a row on its default stand.
export interface Display {
  stand?: StandKind
  at?: [side: number, depth: number] // metres right of the wall's centre line, and from the room centre towards the wall
  radius?: number // stand radius
  scale?: number // model scale
  fx?: Partial<Fx>
}

export interface Stand {
  object: THREE.Object3D
  top: number // height objects stand on
  update?: (t: number) => void
}

export interface ExitDoor {
  object: THREE.Object3D
  open: (done: () => void) => void
  update: (dt: number) => void
  carpet?: THREE.Object3D | null
}

// A room's interior design: shell, decor, lighting, stands, and default presentation.
export interface Stage {
  size: number // square room side, metres
  height: number
  doorScale: number
  shadows: boolean // exhibit spotlights cast real-time shadows (costly: one shadow pass per light)
  build: (scene: THREE.Scene, room: Room) => ((t: number) => void) | undefined
  stand: (kind: StandKind, radius: number, room: Room) => Stand
  fx: (kind: StandKind) => Fx
  plaque?: { style: SignStyle; post: THREE.Material } // name plate in front of each exhibit; omit for none
  exitDoor?: (room: Room) => ExitDoor // custom interior exit door; defaults to industrial garage door
}

// Orientation of exhibit wall w (0 left, 1 front, 2 right) seen from the room centre.
// An object rotated by `yaw` faces the centre with its +z side.
export function wallFrame(w: number) {
  const yaw = Math.PI / 2 - (w * Math.PI) / 2
  return {
    yaw,
    fwd: new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)),
    right: new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)),
  }
}

const radial = () =>
  drawnTex('radial', 128, (g, s) => {
    const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2)
    gr.addColorStop(0, 'rgba(255,255,255,1)')
    gr.addColorStop(0.5, 'rgba(255,255,255,0.45)')
    gr.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = gr
    g.fillRect(0, 0, s, s)
  })

// Soft contact shadow and light pool on the stand under a floating object; both fade as it rises.
export function presentation(fx: Fx, radius: number) {
  const g = new THREE.Group()
  const disc = (size: number, m: THREE.Material, y: number) => {
    const me = new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), m)
    me.position.y = y
    me.userData.noCast = true
    me.renderOrder = 1
    g.add(me)
    return me
  }
  const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, map: radial(), transparent: true, depthWrite: false, opacity: fx.shadow })
  const haloMat = new THREE.MeshBasicMaterial({ color: fx.halo ?? 0, map: radial(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: fx.haloIntensity })
  const shadow = fx.shadow > 0 ? disc(radius * 1.9, shadowMat, 0.004) : null
  const halo = fx.halo !== null ? disc(radius * 2.6, haloMat, 0.006) : null
  return {
    object: g,
    update: (height: number, active: boolean) => {
      const k = THREE.MathUtils.clamp(1 - height / (radius * 2.5 + 0.5), 0.25, 1)
      if (shadow) {
        shadowMat.opacity = fx.shadow * k
        shadow.scale.setScalar(1.15 - k * 0.15)
      }
      if (halo) haloMat.opacity = fx.haloIntensity * (active ? 1.8 : 1) * (0.85 + 0.15 * k)
    },
  }
}

// Small lectern with the exhibit's name, angled towards the visitor.
export function plaque(text: string, style: SignStyle, post: THREE.Material) {
  const g = new THREE.Group()
  const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.9, 0.06), post)
  leg.position.y = 0.45
  const plate = sign(text, 1.1, 0.3, style)
  plate.position.set(0, 0.95, 0.06)
  plate.rotation.x = -0.6
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.36, 0.03), post)
  back.position.set(0, 0.94, 0.04)
  back.rotation.x = -0.6
  g.add(leg, back, plate)
  return g
}
