import * as THREE from 'three'

// One place to tune how every space is exposed and lit. Rule of thumb that keeps things readable:
// only real light sources (bulbs, flames, neon) have emissive intensity above bloom.threshold;
// backlit panels, screens and lettering stay below it, so they never smear into halos.
export const LIGHTING = {
  toneMapping: THREE.AgXToneMapping, // rolls highlights off gently instead of burning them to white
  exposure: 1.15,
  envPeak: 3, // brightest panel of the reflection environment (relative to its walls ≈ 1)
  env: { exterior: 1.2, gallery: 0.9, room: 0.8 }, // image-based fill + reflections
  bloom: { strength: 0.2, radius: 0.35, threshold: 1.6 },
  ao: { blend: 0.7, radius: 0.45 },
  grade: { saturation: 1.08, contrast: 1.04, vignette: 0.25 },
  backlight: 0.22, // max emissive for panels seen through glass or behind doors
  textGlow: 0.6, // max emissive for lit lettering: below the bloom threshold
}
