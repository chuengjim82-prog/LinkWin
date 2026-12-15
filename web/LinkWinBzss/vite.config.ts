import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src')
    }
  },
  server: {
    fs: { allow: [import.meta.dirname, path.resolve(import.meta.dirname, '../shared')] },
    host: '127.0.0.1',
    port: 6680,
    strictPort: true,
    proxy: {
      '/base/api': {
        target: 'http://localhost:6600',
        changeOrigin: true
      },
      '/bzss/api': {
        target: 'http://localhost:6600',
        changeOrigin: true
      },
      '/api/auth': {
        target: 'http://localhost:6602',
        changeOrigin: true
      },
      '/api': {
        target: 'http://localhost:6603',
        changeOrigin: true
      }
    }
  }
})
