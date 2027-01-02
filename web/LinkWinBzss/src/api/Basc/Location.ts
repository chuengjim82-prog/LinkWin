import type { LocationRow, LocationKind } from '@/types/Basc/Location'
import { api } from '@/api'
import { optionsCache } from '@/api/Common/OptionCache'
export class LocationError extends Error {
  constructor(
    readonly key:
      | 'Customer.ListInvalid'
      | 'Customer.ListChanged'
      | 'Customer.RowInvalid'
      | 'Customer.ListDuplicate'
      | 'Customer.Incomplete'
  ) {
    super(key)
  }
}
type Page<T> = { total: number; items: T[] }

function isValidRow(kind: LocationKind, row: LocationRow[LocationKind]) {
  if (!Number.isSafeInteger(row?.id) || row.id <= 0) return false
  if (kind === 'city') {
    return (
      'countryId' in row &&
      Number.isSafeInteger(row.countryId) &&
      row.countryId > 0 &&
      typeof row.names?.zh === 'string' &&
      row.names.zh.trim() !== ''
    )
  }
  return (
    'code2' in row &&
    [row.names?.zh || row.displayName, row.code2, row.code3].every(
      (value) => typeof value === 'string' && value.trim() !== ''
    )
  )
}

async function loadLocations<K extends LocationKind>(
  kind: K,
  endpoint: string,
  signal: AbortSignal
) {
  const rows: LocationRow[K][] = []
  const ids = new Set<number>()

  let expectedTotal: number | undefined
  for (let page = 1; ; page++) {
    const path = `${endpoint}${endpoint.includes('?') ? '&' : '?'}page=${page}&size=200`
    const { items, total } = await api<Page<LocationRow[K]>>(path, { signal })
    if (!Array.isArray(items) || !Number.isSafeInteger(total) || total < 0) {
      throw new LocationError('Customer.ListInvalid')
    }
    expectedTotal ??= total
    if (total !== expectedTotal) throw new LocationError('Customer.ListChanged')
    for (const row of items) {
      if (!isValidRow(kind, row)) throw new LocationError('Customer.RowInvalid')
      if (ids.has(row.id)) throw new LocationError('Customer.ListDuplicate')
      ids.add(row.id)
      rows.push(row)
    }
    if (rows.length === total) return rows
    if (!items.length || rows.length > total) throw new LocationError('Customer.Incomplete')
  }
}

export function locationPath(kind: LocationKind, countryId?: number | null) {
  if (kind === 'country') return '/base/api/basc/country'
  return '/base/api/basc/city' + (countryId == null ? '' : '?countryId=' + countryId)
}
export function listLocations<K extends LocationKind>(kind: K, endpoint: string) {
  return optionsCache.get(endpoint, kind === 'city' ? 10 : 30, (signal) =>
    loadLocations(kind, endpoint, signal)
  )
}

export async function searchCities(
  countryId: number,
  keyword: string,
  page: number,
  signal: AbortSignal
) {
  const params = new URLSearchParams({ keyword, page: String(page), size: '30' })
  const result = await api<Page<LocationRow['city']>>(
    locationPath('city', countryId) + '&' + params.toString(),
    { signal }
  )
  if (!Array.isArray(result?.items) || !Number.isSafeInteger(result.total) || result.total < 0)
    throw new LocationError('Customer.ListInvalid')
  if (result.items.some((city) => !isValidRow('city', city) || city.countryId !== countryId))
    throw new LocationError('Customer.RowInvalid')
  return result
}
