import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  resolve: {
    dedupe: ['react', 'react-dom', 'antd', '@ant-design/icons'],
    alias: {
      '@shared': path.resolve(import.meta.dirname, '../shared'),
      '@': path.resolve(import.meta.dirname, 'src')
    }
  },
  build: {
    rolldownOptions: {
      output: {
        strictExecutionOrder: true,
        codeSplitting: {
          groups: [
            { name: 'vendor-initial', tags: ['$initial'], test: /node_modules/, maxSize: 720000 },
            {
              name: 'vendor',
              test: /node_modules/,
              entriesAware: true,
              entriesAwareMergeThreshold: 20000,
              maxSize: 720000
            }
          ]
        }
      }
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
