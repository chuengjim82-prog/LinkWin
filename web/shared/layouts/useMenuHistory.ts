import { useEffect, useState } from 'react'
import type { MenuTarget } from '../components/MenuTools'

function readPaths(key: string, limit: number) {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    if (Array.isArray(data))
      return [
        ...new Set(
          data.filter(
            (value): value is string =>
              typeof value === 'string' && value.startsWith('/') && value !== '/home'
          )
        )
      ].slice(0, limit)
  } catch {
    /* 本地记录损坏时从空列表开始。 */
  }
  return []
}

function initial(scope: string) {
  return {
    scope,
    recent: readPaths('linkwin-recent-menus:' + scope, 5),
    pins: readPaths('linkwin-pinned-menus:' + scope, 100)
  }
}

export default function useMenuHistory(
  account: string,
  path: string | undefined,
  resolve: (path: string) => MenuTarget | undefined
) {
  const scope = (document.body.dataset.app || 'base') + ':' + encodeURIComponent(account)
  const [history, setHistory] = useState(() => initial(scope))
  const { pins, recent } = history
  if (history.scope !== scope) {
    setHistory(initial(scope))
  } else if (path && path !== '/home' && recent[0] !== path) {
    setHistory({ ...history, recent: [path, ...recent.filter((p) => p !== path)].slice(0, 5) })
  }

  useEffect(() => {
    if (!account) return
    try {
      localStorage.setItem('linkwin-recent-menus:' + scope, JSON.stringify(recent))
      localStorage.setItem('linkwin-pinned-menus:' + scope, JSON.stringify(pins))
    } catch {
      /* 存储受限时只保留当前工作区的偏好。 */
    }
  }, [account, scope, pins, recent])
  function allowed(paths: string[]) {
    return paths.map(resolve).filter((item): item is MenuTarget => !!item && item.path !== '/home')
  }
  function toggleFavorite(item: MenuTarget) {
    const next = pins.includes(item.path)
      ? pins.filter((p) => p !== item.path)
      : [item.path, ...pins].slice(0, 100)
    setHistory({ ...history, pins: next })
  }
  return { favorites: allowed(pins), recentItems: allowed(recent), toggleFavorite }
}
