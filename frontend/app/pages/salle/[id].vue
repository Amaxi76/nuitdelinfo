<script setup lang="ts">
import { rooms } from '~/data/rooms'

const route = useRoute()
const room = rooms.find((r) => r.id === route.params.id)
if (!room) throw createError({ statusCode: 404, statusMessage: 'Salle introuvable' })
const exit = () => navigateTo({ path: '/hall', query: { salle: room.id } })
</script>

<template>
  <CarShowroom v-if="room.carShowroom" :room="room" @exit="exit" />
  <MuseumRoom v-else-if="room.walls" :room="room" @exit="exit" />
  <MemeArcade v-else-if="room.arcade" :room="room" @exit="exit" />
  <CookieLab v-else-if="room.cookieLab" :room="room" @exit="exit" />
  <TechLab v-else-if="room.techLab" :room="room" @exit="exit" />
  <CasinoRoom v-else-if="room.casino" :room="room" @exit="exit" />
  <ToiletRoom v-else :room="room" @exit="exit" />
</template>
