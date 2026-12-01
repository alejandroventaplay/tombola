import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { apiPlugin } from './server/api-plugin.ts'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), apiPlugin({ token: env.TOMBOLA_TOKEN || undefined })],
    server: { port: 5240 },
    preview: { port: 5240 },
  }
})
