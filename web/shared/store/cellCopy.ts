import { createContext, useEffect, useState } from 'react'

export const CellCopyEnabled = createContext(true)

function read(key: string) {
  try {
    return localStorage.getItem(key) !== 'off'
  } catch {
    return true
  }
}

export function useCellCopy(account: string) {
  const key =
    'linkwin-cell-copy:' + (document.body.dataset.app || 'base') + ':' + encodeURIComponent(account)
  const [choice, setChoice] = useState(() => ({ key, enabled: read(key) }))
  const enabled = choice.key === key ? choice.enabled : read(key)

  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key === key || event.key === null) setChoice({ key, enabled: read(key) })
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [key])

  function toggle() {
    setChoice({ key, enabled: !enabled })
    if (!account) return
    try {
      localStorage.setItem(key, enabled ? 'off' : 'on')
    } catch {
      // 浏览器禁用存储时仍允许在当前页面切换。
    }
  }

  return { enabled, toggle }
}
