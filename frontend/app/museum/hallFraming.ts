import * as THREE from 'three'

export const EYE = 1.7 // camera height in the hall, the same for every entrance
// What must be in frame for every bay: columns to columns, floor to the top of the entablature.
const FRAME = { halfW: 8.8, top: 13.4, z: 1 } // top: entablature (12.55 m), plus its front edge being nearer
const Z_LIMIT = 14.5 // the south colonnade starts behind this

// Distance (camera z) and upward tilt that fit FRAME on screen for a vertical fov (degrees) and aspect ratio.
export function framing(vfov: number, aspect: number) {
  const half = THREE.MathUtils.degToRad(vfov) / 2
  const hHalf = Math.atan(Math.tan(half) * aspect)
  const up = FRAME.top - EYE
  let d = FRAME.halfW / Math.tan(hHalf) // wide enough
  while ((Math.atan(up / d) + Math.atan(EYE / d)) / 2 > half * 0.96 && d < 40) d += 0.05 // and tall enough, with a margin
  const pitch = (Math.atan(up / d) - Math.atan(EYE / d)) / 2 // centres floor-to-top vertically
  return { z: Math.min(FRAME.z + d, Z_LIMIT), pitch }
}
