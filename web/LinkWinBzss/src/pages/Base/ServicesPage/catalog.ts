import { useFunctionAccess } from '@shared/useFunctionAccess'
import { useServiceCatalog, type ServiceText } from '@/i18n/serviceLanguage'
import useLanguage from '@shared/i18n/useLanguage'
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom'
import { api } from '@/api'
import { serv1Kinds } from '@/resources'

export type Names = Record<string, string | null>

export function useCatalogName() {
  const { langCode, defaultCode } = useLanguage()
  return (names: Names) => names[langCode] || names[defaultCode] || names.zh || ''
}

export type Serv1Kind = {
  sortIndex: number
  id: number
  code: string
  names: Names
  displayName: string
  remark?: string | null
  creatorNic?: string
  updaterNic?: string
  deleterNic?: string
}
export type CatalogRow = {
  id: number
  servKindId: number
  code: string
  names: Names
  displayName: string
} & Record<string, unknown>
export type Page<T> = { items: T[]; total: number }
export type Query = { keyword: string; page: number; size: number }
export const initialQuery: Query = { keyword: '', page: 1, size: 20 }

export async function loadKinds(signal: AbortSignal, text: ServiceText) {
  const kinds: Serv1Kind[] = []
  for (let page = 1; ; page++) {
    const data = await api<Page<Serv1Kind>>(
      `${serv1Kinds.apiRoot}${serv1Kinds.path}?page=${page}&size=200`,
      { signal }
    )
    if (!Number.isSafeInteger(data.total) || data.total < 0 || !Array.isArray(data.items)) {
      throw new Error(text('Serv1Kind.Invalid'))
    }
    kinds.push(...data.items)
    if (kinds.length >= data.total) {
      if (
        kinds.length !== data.total ||
        new Set(kinds.map((kind) => kind.id)).size !== kinds.length
      ) {
        throw new Error(text('Serv1Kind.Changed'))
      }
      return kinds
    }
    if (!data.items.length) throw new Error(text('Serv1Kind.Incomplete'))
  }
}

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
export function useServicePages() {
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  function open(values: Record<string, string>, listQuery?: Query) {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(values)) next.set(key, value)
    setParams(next, {
      state: { servicePage: true, listQuery: listQuery ?? location.state?.listQuery }
    })
  }
  function back() {
    if (location.state?.servicePage) navigate(-1)
    else setParams({}, { replace: true })
  }
  function continueAdding(key: string) {
    if (params.get(key) === 'new') return
    const next = new URLSearchParams(params)
    next.set(key, 'new')
    setParams(next, { replace: true, state: location.state })
  }
  return {
    params,
    open,
    back,
    continueAdding,
    listQuery: location.state?.listQuery as Query | undefined
  }
}

export function useAllowedEditor(value: string | null) {
  const can = useFunctionAccess()
  return can(value === 'new' ? 'create' : 'edit') ? value : null
}
