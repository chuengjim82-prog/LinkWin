import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

const iconModule = /@ant-design[\\/](icons[\\/]es[\\/]icons|icons-svg[\\/]es[\\/]asn)[\\/]/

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
            // 页面直接引用的图标也有图标库动态入口，先分离这些共享模块。
            {
              name: 'icons-shared',
              test: iconModule,
              minShareCount: 2,
              includeDependenciesRecursively: false
            },
            {
              // 按风格加载，避免显示一个菜单图标就下载整个图标库。
              debugName: 'icons-catalog',
              name: (id) => {
                const file = path.basename(id)
                if (file.endsWith('Filled.js')) return 'icons-filled'
                if (file.endsWith('TwoTone.js')) return 'icons-two-tone'
                // 线框图标最多，按首字母分两包，组件和对应 SVG 保持在同一包。
                return /^[A-L]/.test(file) ? 'icons-outlined-a-l' : 'icons-outlined-m-z'
              },
              test: iconModule,
              includeDependenciesRecursively: false
            },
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
      '/bzss/api': {
        target: 'http://localhost:6600',
        changeOrigin: true
      },
      '/api': {
        target: 'http://localhost:6602',
        changeOrigin: true
      },
      '/base': {
        target: 'http://localhost:6600',
        changeOrigin: true
      },
      '/file': {
        target: 'http://localhost:6600',
        changeOrigin: true
      }
    }
  }
})
