import type { Pricing } from '@/types/Common/BjItem'
import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

export default function useBjItemEditor<T extends { id: number }>(parent: string, items: T[]) {
  const location = useLocation()
  const { pathname } = location
  const state: unknown = location.state
  const navigate = useNavigate()
  const base = parent + '/items/'
  const adding = pathname === base + 'new'
  const id = pathname.startsWith(base)
    ? pathname.slice(base.length).match(/^(\d+)\/edit$/)?.[1]
    : undefined
  const row = id ? items.find((item) => item.id === Number(id)) : undefined
  const [preset, setPreset] = useState<Pricing>()
  const [session, setSession] = useState(0)
  function open(suffix: string) {
    setSession(0)
    void navigate(base + suffix, { state: { quoteParent: parent } })
  }
  function finish(keepAdding: boolean) {
    if (!keepAdding) return close()
    if (!adding) void navigate(base + 'new', { replace: true, state })
    setSession((current) => current + 1)
  }
  function close() {
    if (
      state &&
      typeof state === 'object' &&
      'quoteParent' in state &&
      state.quoteParent === parent
    )
      void navigate(-1)
    else void navigate(parent, { replace: true })
  }
  return {
    session,
    finish,
    active: adding || !!id,
    missing: !!id && !row,
    row: row && preset ? { ...row, ...preset } : row,
    close,
    editInfo: () => void navigate(parent + '/edit', { state: { quoteParent: parent } }),
    add: () => open('new'),
    edit: (item: T, pricing?: Pricing) => {
      setPreset(pricing)
      open(item.id + '/edit')
    }
  }
}
