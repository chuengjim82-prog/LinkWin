import { iconChunks } from '../shared/iconChunks.mts'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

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
        // 按大小拆分 Ant Design 依赖时，仍须保持模块初始化的先后顺序。
        strictExecutionOrder: true,
        codeSplitting: {
          groups: [
            {
              name: 'vendor-initial',
              tags: ['$initial'],
              test: /node_modules/,
              maxSize: 900_000
            },
            ...iconChunks,
            {
              name: 'vendor',
              test: /node_modules/,
              entriesAware: true,
              entriesAwareMergeThreshold: 20_000,
              maxSize: 900_000
            }
          ]
        }
      }
    }
  },
  server: {
    fs: { allow: [import.meta.dirname, path.resolve(import.meta.dirname, '../shared')] },
    host: '127.0.0.1',
    port: 6670,
    strictPort: true,
    proxy: {
      '^/(base|bzss|file|docs)/api(?:/|[?]|$)': {
        target: loadEnv(mode, import.meta.dirname).VITE_PROXY_TARGET || 'http://localhost:6600',
        changeOrigin: true
      }
    }
  }
}))
