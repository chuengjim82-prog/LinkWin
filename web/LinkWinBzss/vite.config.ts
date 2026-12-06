import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 6613,
    strictPort: true,
    proxy: {
      '/api/auth': {
        target: 'http://localhost:6600',
        changeOrigin: true
      },
      '/api': {
        target: 'http://localhost:6610',
        changeOrigin: true
      }
    }
  }
})
