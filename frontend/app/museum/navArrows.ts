import * as THREE from 'three'
import { sign } from './architecture'
import { drawnTex } from './materials'

// Two 3D direction arrows held at the edges of the view (children of the camera), each with the name of the
// wall it leads to. Hover: soft glow fades in; click: a short press-and-flash. Glow stays below the bloom
// threshold, so it reads as a lit sign, never a blown-out light.
const DEPTH = 3.2 // metres in front of the eye

function arrowGeo() {
  const s = new THREE.Shape()
  s.moveTo(-0.32, -0.07).lineTo(0.06, -0.07).lineTo(0.06, -0.19).lineTo(0.34, 0).lineTo(0.06, 0.19).lineTo(0.06, 0.07).lineTo(-0.32, 0.07).closePath()
  return new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.018, bevelSegments: 3 })
}

const glowTex = () =>
  drawnTex('arrowGlow', 128, (g, s) => {
    const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2)
    gr.addColorStop(0, 'rgba(255,255,255,0.9)')
    gr.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = gr
    g.fillRect(0, 0, s, s)
  })

// Drawn over the scene: an exhibit or wall between the eye and an arrow never hides it.
function overlay(...ms: THREE.Mesh[]) {
  for (const m of ms) {
    const mat = m.material as THREE.Material
    mat.depthTest = false
    mat.depthWrite = false
    m.renderOrder = 10
  }
}

export function navArrows(camera: THREE.PerspectiveCamera, accent: number) {
  const geo = arrowGeo()
  const make = (dir: -1 | 1) => {
    const g = new THREE.Group()
    const mat = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.35, metalness: 0.15, emissive: accent, emissiveIntensity: 0 })
    const arrow = new THREE.Mesh(geo, mat)
    arrow.scale.x = dir // mirrored for the left arrow
    const halo = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, 0.75),
      new THREE.MeshBasicMaterial({ map: glowTex(), color: accent, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }),
    )
    halo.position.z = -0.03
    g.add(halo, arrow)
    g.userData.pick = dir
    g.userData.dynamic = true // follows the camera: never in the baked shadow maps
    overlay(arrow, halo)
    camera.add(g)
    return { g, mat, halo: halo.material as THREE.MeshBasicMaterial, dir, glow: 0, press: 0, label: null as THREE.Mesh | null }
  }
  const arrows = [make(-1), make(1)]

  return {
    objects: arrows.map((a) => a.g),
    // Wall names under each arrow; called whenever the view changes.
    label(left: string, right: string) {
      for (const a of arrows) {
        if (a.label) {
          a.g.remove(a.label)
          a.label.geometry.dispose()
          ;(a.label.material as THREE.MeshStandardMaterial).map?.dispose()
          ;(a.label.material as THREE.Material).dispose()
        }
        a.label = sign(a.dir < 0 ? left : right, 0.9, 0.13, { fg: '#ffffff', glow: 0.5, font: `600 SIZEpx system-ui, 'Helvetica Neue', Arial, sans-serif` })
        a.label.position.set(0, -0.28, 0.02)
        overlay(a.label)
        a.g.add(a.label)
      }
    },
    press(dir: -1 | 1) {
      arrows.find((a) => a.dir === dir)!.press = 1
    },
    update(dt: number, hover: -1 | 0 | 1) {
      // Keep the arrows near the screen edges whatever the aspect ratio.
      const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * DEPTH
      const halfW = halfH * camera.aspect
      for (const a of arrows) {
        a.g.position.set(a.dir * Math.max(0.55, halfW - 0.55), -halfH * 0.05, -DEPTH)
        a.glow += ((hover === a.dir ? 1 : 0) - a.glow) * Math.min(1, dt * 6) // soft fade in/out
        a.press = Math.max(0, a.press - dt * 3)
        a.mat.emissiveIntensity = 0.08 + a.glow * 0.75 + a.press * 0.6
        a.halo.opacity = a.glow * 0.45 + a.press * 0.4
        const s = 1 + a.glow * 0.08 - Math.sin(a.press * Math.PI) * 0.12 // pressed in, then springs back
        a.g.scale.setScalar(s)
        a.g.position.x += a.dir * Math.sin(a.press * Math.PI) * 0.08 // nudges towards where you are going
      }
    },
  }
}
