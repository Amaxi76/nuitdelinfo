import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { EYE, framing } from '~/museum/hallFraming'

// Same rule as useScene: at least ~80° horizontal view, at least 60° vertical.
const fovFor = (aspect: number) => Math.max(60, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(40)) / aspect)))

describe('Hall framing (hallFraming.ts)', () => {
  for (const [label, aspect] of [['16:9', 16 / 9], ['4:3', 4 / 3], ['21:9', 21 / 9], ['phone portrait', 375 / 812]] as const) {
    it(`fits a whole entrance, columns to entablature, on ${label}`, () => {
      const fov = fovFor(aspect)
      const { z, pitch } = framing(fov, aspect)
      const d = z - 1
      const half = THREE.MathUtils.degToRad(fov) / 2
      expect(z).toBeLessThanOrEqual(14.5)
      expect(Math.atan(8.8 / d)).toBeLessThanOrEqual(Math.atan(Math.tan(half) * aspect) + 1e-6) // columns in frame
      expect(Math.atan((13.4 - EYE) / d) - pitch).toBeLessThanOrEqual(half) // entablature in frame
      expect(Math.atan(EYE / d) + pitch).toBeLessThanOrEqual(half) // floor in frame
    })
  }
})
