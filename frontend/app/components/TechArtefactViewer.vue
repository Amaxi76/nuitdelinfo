<script setup lang="ts">
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { ArtefactId } from '~/data/techLab'
import { assets } from '~/data/assets'
import { loadAsset } from '~/museum/assets'
import { buildArtefact, SIZE } from '~/museum/techArtefacts'

// Close-up of one artefact for the split-screen view: drag to turn it 360°, scroll to zoom.
const props = defineProps<{ id: ArtefactId }>()
const host = ref<HTMLDivElement>()
let controls: OrbitControls | null = null
let disposed = false
onBeforeUnmount(() => {
  disposed = true
  controls?.dispose()
})

useScene(host, ({ scene, camera, canvas }) => {
  scene.background = new THREE.Color(0x03050c)
  const a = buildArtefact[props.id]()
  scene.add(a.object)
  const asset = assets[props.id]
  if (asset)
    loadAsset(asset).then(
      (m) => !disposed && a.dress(m),
      (err) => console.warn(`[assets] ${props.id}: ${asset.src} not loaded, built-in model kept`, err),
    )
  scene.add(new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.006, 8, 96).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x29e6ff })))
  const grid = new THREE.PolarGridHelper(0.55, 12, 4, 64, 0x1d6f8a, 0x123a4a)
  scene.add(grid)
  scene.add(new THREE.HemisphereLight(0x9fb8ff, 0x05060a, 0.8))
  const key = new THREE.DirectionalLight(0xffffff, 2.2)
  key.position.set(1.5, 2, 2)
  const rim = new THREE.PointLight(0x9b4dff, 3, 4, 2)
  rim.position.set(-1, 0.8, -1)
  scene.add(key, rim)

  camera.position.set(0, SIZE * 0.7, 1.35)
  controls = new OrbitControls(camera, canvas)
  controls.target.set(0, SIZE / 2, 0)
  controls.enableDamping = true
  controls.enablePan = false
  controls.minDistance = 0.6
  controls.maxDistance = 3
  controls.update()
  return (t) => {
    controls!.update()
    a.update(t, true)
  }
})
</script>

<template>
  <div ref="host" class="viewer" />
</template>

<style scoped>
.viewer { position: absolute; inset: 0; cursor: grab; touch-action: none; }
.viewer:active { cursor: grabbing; }
</style>
