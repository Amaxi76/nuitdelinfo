// Minimal HTMLCanvasElement / CanvasRenderingContext2D mock for testing Three.js procedural textures in Node.

interface MockGradient {
  addColorStop: (offset: number, color: string) => void
}

function createMockContext2D() {
  let currentFont = '16px sans-serif'

  const gradient = (): MockGradient => ({
    addColorStop: () => {},
  })

  const ctx = {
    fillStyle: '' as string | MockGradient,
    strokeStyle: '' as string | MockGradient,
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    globalAlpha: 1,
    shadowColor: '',
    shadowBlur: 0,
    shadowOffsetX: 0,
    shadowOffsetY: 0,
    textAlign: 'start',
    textBaseline: 'alphabetic',
    get font() {
      return currentFont
    },
    set font(value: string) {
      currentFont = value
    },
    createImageData: (w: number, h: number) => ({
      width: w,
      height: h,
      data: new Uint8ClampedArray(w * h * 4),
    }),
    putImageData: () => {},
    getImageData: (_x: number, _y: number, w: number, h: number) => ({
      width: w,
      height: h,
      data: new Uint8ClampedArray(w * h * 4),
    }),
    createLinearGradient: gradient,
    createRadialGradient: gradient,
    fillRect: () => {},
    strokeRect: () => {},
    clearRect: () => {},
    beginPath: () => {},
    closePath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    arc: () => {},
    ellipse: () => {},
    quadraticCurveTo: () => {},
    bezierCurveTo: () => {},
    rect: () => {},
    roundRect: () => {},
    fill: () => {},
    stroke: () => {},
    clip: () => {},
    save: () => {},
    restore: () => {},
    translate: () => {},
    rotate: () => {},
    scale: () => {},
    setLineDash: () => {},
    fillText: () => {},
    strokeText: () => {},
    measureText: (text: string) => {
      const pxToken = currentFont.split(/\s+/).find((part) => part.endsWith('px'))
      const parsed = pxToken ? Number.parseFloat(pxToken.slice(0, -2)) : Number.NaN
      const px = Number.isFinite(parsed) && parsed > 0 ? parsed : 16
      return { width: text.length * px * 0.58 }
    },
  }

  return ctx
}

function createMockCanvas() {
  const ctx = createMockContext2D()
  return {
    width: 256,
    height: 256,
    getContext: (type: string) => (type === '2d' ? ctx : null),
  }
}

function createMockElement(tag: string) {
  if (tag === 'canvas') return createMockCanvas()
  if (tag === 'img') {
    return {
      width: 256,
      height: 256,
      src: '',
      crossOrigin: null as string | null,
      addEventListener: () => {},
      removeEventListener: () => {},
    }
  }
  return {}
}

if (typeof globalThis.document === 'undefined') {
  ;(
    globalThis as unknown as {
      document: {
        createElement: (tag: string) => unknown
        createElementNS: (_ns: string, tag: string) => unknown
      }
    }
  ).document = {
    createElement: (tag: string) => createMockElement(tag),
    createElementNS: (_ns: string, tag: string) => createMockElement(tag),
  }
}
