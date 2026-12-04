import * as THREE from 'three'
import { box, cyl, hallShell, sign } from '../architecture'
import { M, drawnTex, hash } from '../materials'
import { FX, wallFrame, type Stage } from '../scenography'
import {
  agilityCones,
  ballDisplayRack,
  dumbbellStand,
  galleryPlant,
  lockerBench,
  racketWallDisplay,
  SPORT_DOOR_OPENING,
  sportExitDoor,
  trophyPedestal,
} from '../sportProps'

const R = 12
const H = 4.8

// Parquet sportif clair (érable / chêne clair satiné) à lames décalées
function sportsParquetMaterial() {
  const map = drawnTex('sportsParquetMaple', 512, (g, s) => {
    g.fillStyle = '#dfc196'
    g.fillRect(0, 0, s, s)
    const rows = 16
    const rowH = s / rows
    for (let r = 0; r < rows; r++) {
      const y = r * rowH
      const planks = 3
      const offset = ((r * 137) % s)
      for (let p = -1; p <= planks; p++) {
        const w = s / planks
        const x = p * w + (offset % w) - w * 0.5
        const shade = (hash(r, p + 10, 42) - 0.5) * 24
        const cr = Math.min(255, Math.max(0, Math.round(224 + shade)))
        const cg = Math.min(255, Math.max(0, Math.round(191 + shade * 0.9)))
        const cb = Math.min(255, Math.max(0, Math.round(145 + shade * 0.8)))
        g.fillStyle = `rgb(${cr},${cg},${cb})`
        g.fillRect(x, y, w, rowH)

        // Veines fines du bois clair
        g.strokeStyle = 'rgba(145, 102, 54, 0.14)'
        g.lineWidth = 1
        for (let l = 0; l < 3; l++) {
          const ly = y + (l + 0.5) * (rowH / 3)
          g.beginPath()
          g.moveTo(x, ly)
          g.lineTo(x + w, ly + (hash(r + l, p, 9) - 0.5) * 2.5)
          g.stroke()
        }

        // Joint subtil entre lames
        g.strokeStyle = 'rgba(128, 92, 52, 0.28)'
        g.lineWidth = 1.2
        g.strokeRect(x, y, w, rowH)
      }
    }
  })
  return new THREE.MeshStandardMaterial({
    map,
    roughness: 0.3,
    metalness: 0.04,
  })
}

// Marquages graphiques subtils au sol inspirés des lignes de terrains de sport
function courtMarkingsOverlay() {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 1024
  const g = c.getContext('2d')!
  g.clearRect(0, 0, c.width, c.height)

  const S = c.width
  const pad = S * 0.075

  // Cadre extérieur façon terrain indoor
  g.strokeStyle = 'rgba(255, 255, 255, 0.65)'
  g.lineWidth = 6
  g.strokeRect(pad, pad, S - pad * 2, S - pad * 2)

  // Filet bleu cobalt discret
  g.strokeStyle = 'rgba(54, 67, 186, 0.22)'
  g.lineWidth = 3
  g.strokeRect(pad + 14, pad + 14, S - (pad + 14) * 2, S - (pad + 14) * 2)

  // Ligne médiane transversale (entre mur gauche et mur droit)
  g.strokeStyle = 'rgba(255, 255, 255, 0.5)'
  g.lineWidth = 4
  g.beginPath()
  g.moveTo(pad, S / 2)
  g.lineTo(S - pad, S / 2)
  g.stroke()

  // Cercle central façon terrain de basket / multisport
  g.strokeStyle = 'rgba(255, 255, 255, 0.68)'
  g.lineWidth = 6
  g.beginPath()
  g.arc(S / 2, S / 2, S * 0.145, 0, Math.PI * 2)
  g.stroke()

  g.strokeStyle = 'rgba(54, 67, 186, 0.28)'
  g.lineWidth = 4
  g.beginPath()
  g.arc(S / 2, S / 2, S * 0.115, 0, Math.PI * 2)
  g.stroke()

  // Arcs de raquette / 3 points discrets face aux murs gauche et droit
  g.strokeStyle = 'rgba(255, 255, 255, 0.5)'
  g.lineWidth = 4.5
  g.beginPath()
  g.arc(pad, S / 2, S * 0.21, -Math.PI / 2, Math.PI / 2)
  g.stroke()
  g.beginPath()
  g.arc(S - pad, S / 2, S * 0.21, Math.PI / 2, (3 * Math.PI) / 2)
  g.stroke()

  // Zone graphique légère autour du bureau central (vers -z = haut du canvas)
  g.strokeStyle = 'rgba(54, 67, 186, 0.22)'
  g.lineWidth = 4
  g.strokeRect(S * 0.36, S * 0.19, S * 0.28, S * 0.15)

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8

  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(R - 0.1, R - 0.1).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      roughness: 0.35,
    }),
  )
  mesh.position.y = 0.005
  mesh.userData.noCast = true
  return mesh
}

// Panneau acoustique vertical en tasseaux de bois clair sur feutre gris doux
function acousticSlatPanel(width: number, height: number) {
  const g = new THREE.Group()
  const felt = M.matte(0x47505e, 0.92)
  const slatMat = M.wood(0xd9b584)
  g.add(box(width, height, 0.02, felt, 0, 0, 0.01))
  const step = 0.095
  const count = Math.floor((width - 0.04) / step)
  const startX = -((count - 1) * step) / 2
  for (let i = 0; i < count; i++) {
    g.add(box(0.048, height - 0.02, 0.03, slatMat, startX + i * step, 0, 0.03))
  }
  return g
}

// Spot orientable sur rail de plafond
function trackSpot(x: number, y: number, z: number, aimX: number, aimY: number, aimZ: number) {
  const g = new THREE.Group()
  const black = M.metal(0x1b1f26, 0.35)
  g.position.set(x, y, z)
  g.add(cyl(0.022, 0.022, 0.08, black, 0, 0.04, 0, 12))
  const head = new THREE.Group()
  head.add(cyl(0.052, 0.06, 0.17, black, 0, 0, 0, 18).rotateX(Math.PI / 2))
  const lens = cyl(0.045, 0.045, 0.01, M.light(0xfff5e4, 1.5), 0, 0, 0.086, 16).rotateX(Math.PI / 2)
  lens.userData.noCast = true
  head.add(lens)
  head.lookAt(aimX - x, aimY - y, aimZ - z)
  g.add(head)
  return g
}

export const sportGallery: Stage = {
  size: R,
  height: H,
  doorScale: 1,
  shadows: false,
  fx: () => ({
    ...FX.classic,
    lift: 0,
    float: 0,
    floatSpeed: 0,
    spin: 0,
    hoverScale: 1,
    halo: null,
    haloIntensity: 0,
    shadow: 0,
    light: 18,
  }),

  exitDoor() {
    return sportExitDoor(R)
  },

  build(scene) {
    // Ambiance lumineuse contemporaine
    scene.background = new THREE.Color(0xf3f5f8)
    scene.environmentIntensity = 1.12

    const wallMat = M.plaster(0xf2f2ee)
    const ceilingMat = M.plaster(0xfafafa)
    const shell = hallShell(R, H, R, wallMat, sportsParquetMaterial(), ceilingMat)
    // Mur de sortie (+z) rebâti avec une baie : les battants s'ouvrent dans le renfoncement de la porte, pas dans le mur.
    const mats = shell.material as THREE.Material[]
    mats[4] = mats[4]!.clone()
    mats[4].visible = false
    const ow = SPORT_DOOR_OPENING.w * this.doorScale
    const oh = SPORT_DOOR_OPENING.h * this.doorScale
    const side = (R - ow) / 2
    for (const s of [-1, 1]) scene.add(box(side, H, 0.02, wallMat, s * (R - side) / 2, H / 2, R / 2 + 0.01))
    scene.add(box(ow, H - oh, 0.02, wallMat, 0, (H + oh) / 2, R / 2 + 0.01))
    scene.add(shell)
    scene.add(courtMarkingsOverlay())

    // Éclairage global naturel, clair et dynamique
    scene.add(new THREE.HemisphereLight(0xf9fcff, 0xdec6a0, 1.25))
    const sun = new THREE.DirectionalLight(0xfffaf0, 1.05)
    sun.position.set(2.2, H + 1.5, 1.6)
    sun.castShadow = true
    sun.shadow.mapSize.set(1024, 1024)
    sun.shadow.camera.near = 0.5
    sun.shadow.camera.far = 18
    sun.shadow.camera.left = -7
    sun.shadow.camera.right = 7
    sun.shadow.camera.top = 7
    sun.shadow.camera.bottom = -7
    sun.shadow.bias = -0.0005
    scene.add(sun)

    // Lumières d'appoint douces pour éviter les coins sombres
    for (const [x, z] of [[-3.8, -3.8], [3.8, -3.8], [-3.8, 3.8], [3.8, 3.8]] as const) {
      const fill = new THREE.PointLight(0xf7fbff, 3.8, 12, 1.6)
      fill.position.set(x, H - 0.65, z)
      scene.add(fill)
    }

    const place = (o: THREE.Object3D, w: number, side: number, depth: number, y: number) => {
      const f = wallFrame(w)
      o.position.copy(f.fwd).multiplyScalar(depth).addScaledVector(f.right, side).setY(y)
      o.rotation.y = f.yaw
      return scene.add(o)
    }

    const wainscotMat = M.matte(0xe7e9ee, 0.65)
    const moldingMat = M.matte(0xffffff, 0.45)
    const plinthMat = M.wood(0xcda675)
    const corniceMat = M.matte(0xdfe3ea, 0.5)
    const cobaltAccent = M.matte(0x3643ba, 0.45)
    const terracottaAccent = M.matte(0xd95632, 0.45)

    // Architecture des 4 murs : soubassements, moulures modernes, plinthes bois clair et panneaux acoustiques
    for (let w = 0; w < 4; w++) {
      // Corniche haute périmétrique
      place(box(R, 0.14, 0.08, corniceMat), w, 0, R / 2 - 0.04, H - 0.07)

      if (w === 3) {
        // Mur de la porte : soubassement interrompu proprement de part et d'autre de la porte
        for (const s of [-1, 1]) {
          const segW = 3.8
          const sx = s * (R / 2 - segW / 2)
          place(box(segW, 0.96, 0.03, wainscotMat), w, sx, R / 2 - 0.015, 0.48)
          place(box(segW, 0.055, 0.055, moldingMat), w, sx, R / 2 - 0.028, 0.98)
          place(box(segW, 0.14, 0.04, plinthMat), w, sx, R / 2 - 0.02, 0.07)
          // Panneaux acoustiques en bois clair encadrant la porte
          place(acousticSlatPanel(1.35, 3.2), w, s * 4.45, R / 2 - 0.02, 2.65)
        }
        continue
      }

      // Soubassement + moulure horizontale + plinthe bois clair
      place(box(R, 0.96, 0.03, wainscotMat), w, 0, R / 2 - 0.015, 0.48)
      place(box(R, 0.055, 0.055, moldingMat), w, 0, R / 2 - 0.028, 0.98)
      place(box(R, 0.14, 0.04, plinthMat), w, 0, R / 2 - 0.02, 0.07)

      // Panneaux acoustiques verticaux en bois clair sur les ailes de chaque mur
      for (const sx of [-4.6, 4.6]) {
        place(acousticSlatPanel(1.6, 3.25), w, sx, R / 2 - 0.02, 2.68)
      }
    }

    // Mur frontal (w = 1, derrière le poste informatique) : signalétique de galerie contemporaine & lignes graphiques
    place(box(5.6, 0.055, 0.025, cobaltAccent), 1, 0, R / 2 - 0.02, 3.55)
    place(box(3.4, 0.03, 0.025, terracottaAccent), 1, 0, R / 2 - 0.02, 3.45)
    const wallBanner = sign('GALERIE DU SPORT', 4.8, 0.56, {
      fg: '#1e293b',
      font: `800 SIZEpx system-ui, 'Helvetica Neue', Arial, sans-serif`,
    })
    place(wallBanner, 1, 0, R / 2 - 0.04, 3.92)
    const wallSub = sign('PERFORMANCE · ICÔNES · ÉQUIPEMENT INTERACTIF', 5.2, 0.24, {
      fg: '#475569',
      font: `600 SIZEpx system-ui, 'Helvetica Neue', Arial, sans-serif`,
    })
    place(wallSub, 1, 0, R / 2 - 0.04, 3.2)

    // Panneaux décoratifs graphiques minimalistes sur le mur frontal (encadrant le centre sans le charger)
    for (const [sx, label, accent] of [
      [-2.3, 'ESPRIT\nOLYMPIQUE', '#2563eb'],
      [2.3, 'DESIGN &\nPERFORMANCE', '#d95632'],
    ] as const) {
      place(box(1.55, 1.55, 0.03, M.matte(0xffffff, 0.45)), 1, sx, R / 2 - 0.02, 2.05)
      place(box(1.55, 0.05, 0.04, M.matte(0x1e293b, 0.5)), 1, sx, R / 2 - 0.025, 2.81)
      const panelText = sign(label, 1.32, 0.52, {
        fg: accent,
        font: `800 SIZEpx system-ui, Arial, sans-serif`,
      })
      place(panelText, 1, sx, R / 2 - 0.04, 2.05)
    }

    // Plafond : grande verrière lumineuse centrale + rails de spots orientables
    const skyW = 7.2
    const frameMat = M.matte(0xf1f5f9, 0.4)
    const skylightPane = new THREE.Mesh(
      new THREE.PlaneGeometry(skyW, skyW).rotateX(Math.PI / 2),
      M.light(0xf7fbff, 1.05),
    )
    skylightPane.position.set(0, H - 0.03, 0)
    skylightPane.userData.noCast = true
    scene.add(skylightPane)

    // Caisson & meneaux architecturaux de la verrière
    for (const s of [-1, 1]) {
      const b1 = box(skyW + 0.3, 0.18, 0.16, frameMat, 0, H - 0.09, s * (skyW / 2 + 0.08))
      const b2 = box(0.16, 0.18, skyW + 0.3, frameMat, s * (skyW / 2 + 0.08), H - 0.09, 0)
      b1.userData.noCast = b2.userData.noCast = true
      scene.add(b1, b2)
    }
    for (const offset of [-skyW / 6, skyW / 6]) {
      const m1 = box(skyW, 0.09, 0.07, frameMat, 0, H - 0.07, offset)
      const m2 = box(0.07, 0.09, skyW, frameMat, offset, H - 0.07, 0)
      m1.userData.noCast = m2.userData.noCast = true
      scene.add(m1, m2)
    }

    // Rails de spots orientables noir mat autour de la verrière
    const railY = H - 0.24
    const railMat = M.metal(0x1c2026, 0.4)
    const railSpan = 8.4
    for (const s of [-1, 1]) {
      const r1 = box(railSpan, 0.035, 0.04, railMat, 0, railY, s * (railSpan / 2))
      const r2 = box(0.04, 0.035, railSpan, railMat, s * (railSpan / 2), railY, 0)
      r1.userData.noCast = r2.userData.noCast = true
      scene.add(r1, r2)
    }
    // Spots orientés vers les portraits, le bureau central et les présentoirs
    scene.add(
      // Vers portrait Mbappé (mur gauche)
      trackSpot(-4.2, railY - 0.05, -0.8, -5.9, 2.2, 0),
      trackSpot(-4.2, railY - 0.05, 0.8, -5.9, 2.2, 0),
      // Vers râtelier ballons & banc gauche
      trackSpot(-4.2, railY - 0.05, 2.8, -5.2, 1.1, 3.0),
      trackSpot(-4.2, railY - 0.05, -2.8, -4.9, 0.6, -2.9),
      // Vers portrait Léon Marchand (mur droit)
      trackSpot(4.2, railY - 0.05, -0.8, 5.9, 2.2, 0),
      trackSpot(4.2, railY - 0.05, 0.8, 5.9, 2.2, 0),
      // Vers raquettes & trophée droit
      trackSpot(4.2, railY - 0.05, -2.8, 5.9, 1.9, -2.9),
      trackSpot(4.2, railY - 0.05, 2.9, 5.1, 1.3, 3.0),
      // Vers bureau informatique central & mur frontal
      trackSpot(-1.4, railY - 0.05, -4.2, 0, 1.1, -2.65),
      trackSpot(1.4, railY - 0.05, -4.2, 0, 1.1, -2.65),
    )

    // ——— Décoration et accessoires sportifs (allée centrale totalement dégagée) ———

    // Mur gauche : présentoir design à ballons (à gauche de Mbappé) + banc vestiaire chic (à droite de Mbappé) + plots
    const rack = ballDisplayRack()
    rack.position.set(-5.22, 0, 2.95)
    rack.rotation.y = Math.PI / 2
    scene.add(rack)

    const bench = lockerBench()
    bench.position.set(-4.95, 0, -3.1)
    bench.rotation.y = Math.PI / 2
    scene.add(bench)

    const cones = agilityCones()
    cones.position.set(-4.55, 0, 4.15)
    scene.add(cones)

    // Mur droit : présentoir mural de raquettes (à gauche de Marchand) + trophée sur piédestal & haltères (à droite)
    const rackets = racketWallDisplay()
    rackets.position.set(5.92, 1.95, -2.95)
    rackets.rotation.y = -Math.PI / 2
    scene.add(rackets)

    const trophy = trophyPedestal()
    trophy.position.set(5.15, 0, 3.0)
    trophy.rotation.y = -Math.PI / 2
    scene.add(trophy)

    const dumbbells = dumbbellStand()
    dumbbells.position.set(5.18, 0, 4.12)
    dumbbells.rotation.y = -Math.PI / 2
    scene.add(dumbbells)

    // Plantes vertes contemporaines dans les 4 angles pour la touche galerie lumineuse et vivante
    for (const [px, pz, rot] of [
      [-5.15, -5.05, 0.4],
      [5.15, -5.05, 1.8],
      [-4.95, 5.1, 2.7],
      [4.95, 5.1, 0.9],
    ] as const) {
      const plant = galleryPlant()
      plant.position.set(px, 0, pz)
      plant.rotation.y = rot
      scene.add(plant)
    }

    // Spotlights d'accentuation dédiés aux présentoirs de décoration
    const makeAccentSpot = (from: [number, number, number], to: [number, number, number], intensity = 16) => {
      const sp = new THREE.SpotLight(0xfff9ef, intensity, 10, 0.55, 0.65)
      sp.position.set(...from)
      sp.target.position.set(...to)
      scene.add(sp, sp.target)
    }
    makeAccentSpot([-3.2, H - 0.3, 2.95], [-5.22, 1.1, 2.95], 16)
    makeAccentSpot([3.2, H - 0.3, -2.95], [5.92, 1.95, -2.95], 16)
    makeAccentSpot([3.2, H - 0.3, 3.0], [5.15, 1.35, 3.0], 18)
  },

  stand(kind) {
    if (kind === 'none') return { object: new THREE.Group(), top: 0 }
    // Socle galerie blanc & bois clair par défaut
    const g = new THREE.Group()
    g.add(box(0.85, 0.96, 0.85, M.matte(0xf5f6f8, 0.4), 0, 0.48, 0))
    g.add(box(0.88, 0.04, 0.88, M.wood(0xdcb98a), 0, 0.98, 0))
    return { object: g, top: 1 }
  },
}
