import path from 'node:path'

const iconModule = /@ant-design[\\/](icons[\\/]es[\\/]icons|icons-svg[\\/]es[\\/]asn)[\\/]/

export const iconChunks = [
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
    name: (id: string) => {
      const file = path.basename(id)
      if (file.endsWith('Filled.js')) return 'icons-filled'
      if (file.endsWith('TwoTone.js')) return 'icons-two-tone'
      // 线框图标最多，按首字母分两包，组件和对应 SVG 保持在同一包。
      return /^[A-L]/.test(file) ? 'icons-outlined-a-l' : 'icons-outlined-m-z'
    },
    test: iconModule,
    includeDependenciesRecursively: false
  }
]
