// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

  // Fade through black between exterior, hall and rooms.
  app: {
    pageTransition: { name: 'fade', mode: 'out-in' },
    head: { htmlAttrs: { lang: 'fr' }, title: "Musée de l'Agora" },
  },

  nitro: {
    serverAssets: [
      { baseName: 'decathlon', dir: './data/decathlon' },
    ],

    preset: "cloudflare_module",

    cloudflare: {
      deployConfig: true,
      nodeCompat: true
    }
  },

  modules: ["nitro-cloudflare-dev"]
})
