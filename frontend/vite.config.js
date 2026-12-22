import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  server: {
    // API_URL permet de viser un autre serveur (par défaut le backend local sur le port 3000)
    proxy: { '/api': process.env.API_URL || 'http://localhost:3000' },
  },
})
