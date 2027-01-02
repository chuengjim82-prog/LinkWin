import { lazy, type ComponentType } from 'react'
import routes from './businessPages.json'

const entries = import.meta.glob<{ default: ComponentType }>('./pages/*/*Page/index.tsx')
const pages: { name: string; path: string; title: string }[] = routes

export const businessPages = pages.map(({ name, path, title }) => {
  const load = entries[`./pages/${name}/index.tsx`]
  if (!load) throw new Error(`缺少业务页面 ${name}/index.tsx`)
  return { path, title, Page: lazy(load) }
})
