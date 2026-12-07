import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Tailwind v4 plugs into Vite directly. No tailwind.config.js or PostCSS
// config is required for the small set of utilities this app uses.
export default defineConfig({
  plugins: [react(), tailwindcss()],
})
