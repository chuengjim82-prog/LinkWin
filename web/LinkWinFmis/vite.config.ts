import { iconChunks } from '../shared/iconChunks.mts'
import path from 'node:path'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => ({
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
            ...iconChunks,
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
    // 等待分段写入完成，避免热更新时缓存空模块。
    watch: { awaitWriteFinish: { stabilityThreshold: 100, pollInterval: 20 } },
    host: '127.0.0.1',
    port: 6690,
    strictPort: true,
    proxy: {
      '^/(base|fmis|file|docs)/api(?:/|[?]|$)': {
        target: loadEnv(mode, import.meta.dirname).VITE_PROXY_TARGET || 'http://localhost:6600',
        changeOrigin: true
      }
    }
  }
}))
