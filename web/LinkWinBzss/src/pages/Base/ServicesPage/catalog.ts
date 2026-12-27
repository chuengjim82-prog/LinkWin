import type { Names, Serv1Kind, Query } from '@/types/Base/Services'

import { useFunctionAccess } from '@shared/useFunctionAccess'
import { useServiceCatalog } from '@/i18n/serviceLanguage'
import useLanguage from '@shared/i18n/useLanguage'
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom'
export { loadKinds } from '@/api/Base/Services'
export type { Names, Serv1Kind, CatalogRow, Page, Query } from '@/types/Base/Services'

export function useCatalogName() {
  const { langCode, defaultCode } = useLanguage()
  return (names: Names) => names[langCode] || names[defaultCode] || names.zh || ''
}

export const initialQuery: Query = { keyword: '', page: 1, size: 20 }

export function filterKinds(kinds: Serv1Kind[], keyword: string) {
  if (!keyword) return kinds
  const text = keyword.toLowerCase()
  return kinds.filter((kind) =>
    [
      ...Object.values(kind.names ?? {}),
      kind.displayName,
      kind.code,
      kind.remark,
      kind.creatorNic,
      kind.updaterNic,
      kind.deleterNic
    ].some((value) => value?.toLowerCase().includes(text))
  )
}

export type Catalog = ReturnType<typeof useServiceCatalog>['catalogs'][number]
function isListQuery(value: unknown): value is Query {
  return (
    !!value &&
    typeof value === 'object' &&
    'keyword' in value &&
    typeof value.keyword === 'string' &&
    'page' in value &&
    typeof value.page === 'number' &&
    'size' in value &&
    typeof value.size === 'number'
  )
}
export function useServicePages() {
  const [params, setParams] = useSearchParams()
  const state: unknown = useLocation().state
  const saved =
    state && typeof state === 'object' && 'listQuery' in state ? state.listQuery : undefined
  const previous = isListQuery(saved) ? saved : undefined
  const navigate = useNavigate()
  function open(values: Record<string, string>, listQuery?: Query) {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(values)) next.set(key, value)
    setParams(next, {
      state: { servicePage: true, listQuery: listQuery ?? previous }
    })
  }
  function back() {
    if (state && typeof state === 'object' && 'servicePage' in state && state.servicePage)
      void navigate(-1)
    else setParams({}, { replace: true })
  }
  function continueAdding(key: string) {
    if (params.get(key) === 'new') return
    const next = new URLSearchParams(params)
    next.set(key, 'new')
    setParams(next, { replace: true, state })
  }
  return {
    params,
    open,
    back,
    continueAdding,
    listQuery: previous
  }
}

export function useAllowedEditor(value: string | null) {
  const can = useFunctionAccess()
  return can(value === 'new' ? 'create' : 'edit') ? value : null
}
