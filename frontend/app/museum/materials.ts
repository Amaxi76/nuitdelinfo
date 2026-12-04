import * as THREE from 'three'

// Procedural, seamless PBR textures painted once on a canvas and shared. No image files to download or host.

const texCache = new Map<string, THREE.CanvasTexture>()
const matCache = new Map<string, THREE.Material>()

function hash(x: number, y: number, s: number) {
  const h = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453
  return h - Math.floor(h)
}
// Value noise on a lattice that wraps every `p` cells, so textures tile without seams.
function vnoise(x: number, y: number, p: number, s: number) {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const xf = x - xi
  const yf = y - yi
  const u = xf * xf * (3 - 2 * xf)
  const v = yf * yf * (3 - 2 * yf)
  const m = (a: number) => ((a % p) + p) % p
  const a = hash(m(xi), m(yi), s)
  const b = hash(m(xi + 1), m(yi), s)
  const c = hash(m(xi), m(yi + 1), s)
  const d = hash(m(xi + 1), m(yi + 1), s)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}
export function fbm(u: number, v: number, period: number, seed: number, oct = 5) {
  let amp = 0.5
  let f = 1
  let sum = 0
  for (let i = 0; i < oct; i++) {
    sum += amp * vnoise(u * period * f, v * period * f, period * f, seed + i * 13)
    amp *= 0.5
    f *= 2
  }
  return sum / (1 - Math.pow(0.5, oct))
}

const rgb = (c: number) => [(c >> 16) & 255, (c >> 8) & 255, c & 255] as const
const mix = (a: number, b: number, t: number) => a + (b - a) * t

function canvasTex(key: string, size: number, paint: (g: CanvasRenderingContext2D, s: number) => void, color = true) {
  let t = texCache.get(key)
  if (!t) {
    const c = document.createElement('canvas')
    c.width = c.height = size
    paint(c.getContext('2d')!, size)
    t = new THREE.CanvasTexture(c)
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace
    t.anisotropy = 8
    texCache.set(key, t)
  }
  return t
}

// Paint per pixel: fn(u, v) returns [r, g, b] in 0..255.
function pixels(key: string, size: number, fn: (u: number, v: number) => readonly number[], color = true) {
  return canvasTex(
    key,
    size,
    (g, s) => {
      const img = g.createImageData(s, s)
      for (let y = 0; y < s; y++)
        for (let x = 0; x < s; x++) {
          const [r, gg, b] = fn(x / s, y / s)
          const i = (y * s + x) * 4
          img.data[i] = r!
          img.data[i + 1] = gg!
          img.data[i + 2] = b!
          img.data[i + 3] = 255
        }
      g.putImageData(img, 0, 0)
    },
    color,
  )
}

// Grey noise used as roughness and bump map: subtle imperfections on every surface.
const grain = (seed: number, period = 6) =>
  pixels(`grain${seed}:${period}`, 256, (u, v) => {
    const n = 150 + 90 * fbm(u, v, period, seed)
    return [n, n, n]
  }, false)

function marbleTex(base: number, vein: number, seed: number, grout = false) {
  const [br, bg, bb] = rgb(base)
  const [vr, vg, vb] = rgb(vein)
  return pixels(`marble${base}:${vein}:${seed}:${grout}`, 512, (u, v) => {
    const n = fbm(u, v, 3, seed)
    const veins = Math.pow(1 - Math.abs(Math.sin(Math.PI * (2 * u + 2 * v + 3.2 * n))), 14) // thin sharp veins
    const cloud = 0.9 + 0.1 * fbm(u, v, 8, seed + 7)
    let t = veins * 0.75
    if (grout && (u < 0.004 || v < 0.004)) t = 0.55
    return [mix(br * cloud, vr, t), mix(bg * cloud, vg, t), mix(bb * cloud, vb, t)]
  })
}

function std(key: string, make: () => THREE.Material) {
  let m = matCache.get(key)
  if (!m) {
    m = make()
    matCache.set(key, m)
  }
  return m
}

// Rewrites UVs from world-sized box projection, so a texture keeps the same physical size on every surface.
export function worldUV<G extends THREE.BufferGeometry>(geo: G, tile = 2): G {
  const p = geo.attributes.position!
  const n = geo.attributes.normal!
  const uv = new Float32Array(p.count * 2)
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i))
    const ay = Math.abs(n.getY(i))
    const az = Math.abs(n.getZ(i))
    let a: number
    let b: number
    if (ax >= ay && ax >= az) {
      a = p.getZ(i)
      b = p.getY(i)
    } else if (ay >= az) {
      a = p.getX(i)
      b = p.getZ(i)
    } else {
      a = p.getX(i)
      b = p.getY(i)
    }
    uv[i * 2] = a / tile
    uv[i * 2 + 1] = b / tile
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  return geo
}

export const M = {
  // Polished Carrara marble: white, grey veins, near-mirror finish.
  marble: (tint = 0xeeeae3, vein = 0x8d8a86, seed = 1) =>
    std(`marble${tint}:${vein}:${seed}`, () =>
      new THREE.MeshStandardMaterial({ map: marbleTex(tint, vein, seed), roughness: 0.38, roughnessMap: grain(seed + 3), bumpMap: grain(seed + 3), bumpScale: 0.4 }),
    ),
  // Large polished floor slabs with fine joints.
  floor: (tint = 0xe7e1d6, vein = 0x9a948c) =>
    std(`floor${tint}:${vein}`, () =>
      new THREE.MeshStandardMaterial({ map: marbleTex(tint, vein, 4, true), roughness: 0.26, roughnessMap: grain(9) }),
    ),
  // Honed travertine/limestone for big walls: warm, porous, matte.
  stone: (tint = 0xd9ccb3) =>
    std(`stone${tint}`, () => {
      const [r, g, b] = rgb(tint)
      const map = pixels(`stone${tint}`, 512, (u, v) => {
        const band = 0.92 + 0.08 * fbm(u * 0.2, v, 4, 21) // sedimentary layers
        const n = 0.9 + 0.12 * fbm(u, v, 10, 22)
        const pore = hash(Math.floor(u * 180), Math.floor(v * 180), 3) > 0.985 ? 0.7 : 1
        const k = band * n * pore
        return [r * k, g * k, b * k]
      })
      return new THREE.MeshStandardMaterial({ map, roughness: 0.85, bumpMap: map, bumpScale: 1.2 })
    }),
  plaster: (tint: number) =>
    std(`plaster${tint}`, () => {
      const [r, g, b] = rgb(tint)
      const map = pixels(`plaster${tint}`, 256, (u, v) => {
        const k = 0.94 + 0.08 * fbm(u, v, 6, 31)
        return [r * k, g * k, b * k]
      })
      return new THREE.MeshStandardMaterial({ map, roughness: 0.9, bumpMap: grain(31, 12), bumpScale: 0.6 })
    }),
  metal: (color: number, roughness = 0.25) =>
    std(`metal${color}:${roughness}`, () =>
      // Floor of 0.15: a perfect mirror turns every nearby lamp into a white blowout.
      new THREE.MeshStandardMaterial({ color, metalness: 1, roughness: Math.max(roughness, 0.15), roughnessMap: grain(41, 3) }),
    ),
  // Brushed metal: fine horizontal streaks.
  brushed: (color: number) =>
    std(`brushed${color}`, () => {
      const map = pixels('brushed', 256, (u, v) => {
        const n = 170 + 70 * vnoise(u * 2, v * 256, 256, 51)
        return [n, n, n]
      }, false)
      return new THREE.MeshStandardMaterial({ color, metalness: 1, roughness: 0.38, roughnessMap: map, bumpMap: map, bumpScale: 0.15 })
    }),
  glass: (tint = 0xbfd4dc) =>
    std(`glass${tint}`, () => new THREE.MeshStandardMaterial({ color: tint, metalness: 0, roughness: 0.06, transparent: true, opacity: 0.25, envMapIntensity: 0.9 })),
  wood: (tint = 0x5a3a22) =>
    std(`wood${tint}`, () => {
      const [r, g, b] = rgb(tint)
      const map = pixels(`wood${tint}`, 512, (u, v) => {
        const k = 0.8 + 0.25 * Math.abs(Math.sin(v * 2 * Math.PI * 10 + fbm(u, v, 4, 61) * 9))
        return [r * k, g * k, b * k]
      })
      return new THREE.MeshStandardMaterial({ map, roughness: 0.45, roughnessMap: grain(61), bumpMap: map, bumpScale: 0.3 })
    }),
  // Deep velvet with vertical folds.
  velvet: (tint: number) =>
    std(`velvet${tint}`, () => {
      const [r, g, b] = rgb(tint)
      const map = pixels(`velvet${tint}`, 256, (u, v) => {
        const k = 0.55 + 0.45 * Math.pow(0.5 + 0.5 * Math.sin(2 * Math.PI * (6 * u + 0.4 * fbm(u, v, 3, 71))), 1.5)
        return [r * k, g * k, b * k]
      })
      return new THREE.MeshPhysicalMaterial({ map, roughness: 0.9, sheen: 1, sheenRoughness: 0.4, sheenColor: new THREE.Color(tint).multiplyScalar(1.6) })
    }),
  // Glazed ceramic tiles with grout; n tiles across, ratio = tile width/height.
  tiles: (tint: number, grout: number, n = 8, ratio = 2) =>
    std(`tiles${tint}:${grout}:${n}:${ratio}`, () => {
      const [r, g, b] = rgb(tint)
      const [gr, gg, gb] = rgb(grout)
      const map = pixels(`tiles${tint}:${grout}:${n}:${ratio}`, 512, (u, v) => {
        const rows = n * ratio
        const row = Math.floor(v * rows)
        const uu = u * n + (row % 2) * 0.5 // running bond
        const fu = uu - Math.floor(uu)
        const fv = v * rows - row
        if (fu < 0.04 || fv < 0.08) return [gr, gg, gb]
        const k = 0.95 + 0.06 * hash(Math.floor(uu), row, 81) - 0.08 * Math.pow(Math.max(0, 0.15 - Math.min(fu, 1 - fu, fv, 1 - fv)) / 0.15, 2)
        return [r * k, g * k, b * k]
      })
      return new THREE.MeshStandardMaterial({ map, roughness: 0.12, bumpMap: map, bumpScale: 0.8 })
    }),
  ceramic: (tint = 0xf7f7f4) => std(`ceramic${tint}`, () => new THREE.MeshStandardMaterial({ color: tint, roughness: 0.18, metalness: 0 })),
  matte: (tint: number, roughness = 0.6) => std(`matte${tint}:${roughness}`, () => new THREE.MeshStandardMaterial({ color: tint, roughness })),
  // Car paint: metallic base under a glossy clear coat.
  paint: (color: number) =>
    std(`paint${color}`, () => new THREE.MeshPhysicalMaterial({ color, metalness: 0.55, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.07 })),
  // Glossy inflatable PVC.
  pvc: (color: number) =>
    std(`pvc${color}`, () => new THREE.MeshPhysicalMaterial({ color, metalness: 0, roughness: 0.28, clearcoat: 0.8, clearcoatRoughness: 0.18 })),
  // Self-lit surface (neon, LED, lamp). Values > 1 feed the bloom pass.
  light: (color: number, intensity = 3) =>
    std(`light${color}:${intensity}`, () => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: color, emissiveIntensity: intensity })),
}

// Marble with a normal map of 20 flutes, for column shafts (CylinderGeometry UVs wrap once around).
export function flutedMarble() {
  return std('fluted', () => {
    const normal = pixels('flutes', 512, (u) => {
      const f = (u * 20) % 1
      const nx = -0.75 * Math.sin(2 * Math.PI * f)
      return [(nx * 0.5 + 0.5) * 255, 128, (Math.sqrt(1 - nx * nx) * 0.5 + 0.5) * 255]
    }, false)
    const base = M.marble() as THREE.MeshStandardMaterial
    return new THREE.MeshStandardMaterial({ map: base.map, roughness: 0.38, roughnessMap: base.roughnessMap, normalMap: normal })
  })
}

// Canvas helpers for themed decals (cards, screens, mosaics…): drawn with the 2D API, cached by key.
export function drawnTex(key: string, size: number, paint: (g: CanvasRenderingContext2D, s: number) => void) {
  return canvasTex(key, size, paint)
}
export { pixels as pixelTex, hash }
