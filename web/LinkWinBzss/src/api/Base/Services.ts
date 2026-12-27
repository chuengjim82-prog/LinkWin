import { loadResourcePage, resourcePath } from '@/api/Common/Resource'
import { api } from '@/api'
import { loadAll } from '@/api/Common/LoadAll'
import { serv1Kinds } from '@/resources'
import type { ServiceText } from '@/i18n/serviceLanguage'
import type { CatalogRow, Page, Serv1Kind, Part } from '@/types/Base/Services'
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
export const loadCatalog = (
  resource: { apiRoot?: string; path: string },
  params: URLSearchParams,
  signal: AbortSignal
) => loadResourcePage<CatalogRow>(resourcePath(resource), params, signal)
export const loadServices = (id: number, signal: AbortSignal) =>
  loadAll<CatalogRow>('/bzss/api/base/serv4-item', { servKindId: String(id) }, signal)
export const loadParts = (id: number, signal: AbortSignal, view = false) =>
  loadAll<Part>(
    '/bzss/api/base/services' + (view ? '-view' : ''),
    { servNameId: String(id) },
    signal
  )
export const appendServices = (id: number, ids: number[]) =>
  api<void>('/bzss/api/base/services/append/' + id, { method: 'POST', body: JSON.stringify(ids) })
