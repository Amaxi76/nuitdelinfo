// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  // Fade through black between exterior, hall and rooms.
  app: { pageTransition: { name: 'fade', mode: 'out-in' } },
  nitro: {
    serverAssets: [
      { baseName: 'decathlon', dir: './data/decathlon' },
    ],
  },
})
