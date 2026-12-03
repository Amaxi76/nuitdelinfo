<script setup lang="ts">
import { rooms } from '~/data/rooms'

const route = useRoute()
const room = rooms.find((r) => r.id === route.params.id)
if (!room) throw createError({ statusCode: 404, statusMessage: 'Salle introuvable' })
</script>

<template>
  <MuseumRoom :room="room!" @exit="navigateTo({ path: '/hall', query: { salle: room!.id } })" />
</template>
