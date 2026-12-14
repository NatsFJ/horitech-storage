import tailwind from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'API_TARGET')
  const proxy = { '/api': env.API_TARGET || 'http://localhost:3000' }
  return {
    plugins: [react(), tailwind()],
    server: { proxy },
    preview: { proxy },
  }
})
