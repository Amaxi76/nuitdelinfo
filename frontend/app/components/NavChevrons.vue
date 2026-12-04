<script setup lang="ts">
// The two side chevrons every room uses to look/step left and right. Only the buttons take pointer events,
// so the 3D scene stays clickable everywhere else.
defineProps<{ prev?: string; next?: string }>()
const emit = defineEmits<{ turn: [dir: -1 | 1] }>()
const pressed = ref<-1 | 0 | 1>(0)
function go(dir: -1 | 1) {
  pressed.value = dir
  emit('turn', dir)
  setTimeout(() => (pressed.value = 0), 260)
}
</script>

<template>
  <button class="chev left" :class="{ pressed: pressed === -1 }" :aria-label="prev ?? 'Précédent'" @click="go(-1)">
    <svg viewBox="0 0 24 48" aria-hidden="true"><path d="M17 6L6 24l11 18" /></svg>
  </button>
  <button class="chev right" :class="{ pressed: pressed === 1 }" :aria-label="next ?? 'Suivant'" @click="go(1)">
    <svg viewBox="0 0 24 48" aria-hidden="true"><path d="M7 6l11 18L7 42" /></svg>
  </button>
</template>

<style scoped>
.chev { position: absolute; z-index: 2; top: 50%; width: 56px; height: 96px; padding: 0; margin: 0; display: grid; place-items: center; border: none; background: none; cursor: pointer; color: #f4f1ea; opacity: 0.55; transform: translateY(-50%); transition: opacity 0.25s, transform 0.25s cubic-bezier(0.2, 0.8, 0.2, 1), filter 0.25s; }
.left { left: clamp(8px, 2.5vw, 32px); }
.right { right: clamp(8px, 2.5vw, 32px); }
svg { width: 26px; height: 52px; overflow: visible; }
path { fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
.chev:hover, .chev:focus-visible { opacity: 1; filter: drop-shadow(0 0 6px #ffffffb0) drop-shadow(0 0 14px #ffffff55); outline: none; }
.left:hover, .left:focus-visible { transform: translate(-4px, -50%) scale(1.08); }
.right:hover, .right:focus-visible { transform: translate(4px, -50%) scale(1.08); }
.left.pressed { transform: translate(-10px, -50%) scale(0.92); }
.right.pressed { transform: translate(10px, -50%) scale(0.92); }
@media (prefers-reduced-motion: reduce) { .chev { transition: opacity 0.2s; } }
</style>
