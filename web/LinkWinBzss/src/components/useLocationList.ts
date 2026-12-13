import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ApiError, api } from '@/api'

type LocationRow = {
  country: { id: number; cnName: string; enName: string; code2: string; code3: string }
  city: { id: number; countryId: number; nameLc: string; nameEn: string }
}
type LocationKind = keyof LocationRow
type Page<T> = { total: number; items: T[] }

function isValidRow(kind: LocationKind, row: LocationRow[LocationKind]) {
  if (!Number.isSafeInteger(row?.id) || row.id <= 0) return false
  if (kind === 'city') {
    return (
      'countryId' in row &&
      Number.isSafeInteger(row.countryId) && row.countryId > 0 &&
      typeof row.nameLc === 'string' && row.nameLc.trim() !== '' &&
      typeof row.nameEn === 'string'
    )
  }
  return 'cnName' in row && [row.cnName, row.enName, row.code2, row.code3].every(
    (value) => typeof value === 'string' && value.trim() !== ''
  )
}

async function loadLocations<K extends LocationKind>(kind: K, signal: AbortSignal) {
  // 单页最多 200 条。城市接口不支持按国家过滤，必须取齐各页再筛选和合并同名项。
  const rows: LocationRow[K][] = []
  const ids = new Set<number>()
  const title = kind === 'country' ? '国家' : '城市'
  let expectedTotal: number | undefined
  for (let page = 1; ; page++) {
    const path = `/base/api/base/${kind}?page=${page}&size=200`
    const { items, total } = await api<Page<LocationRow[K]>>(path, { signal })
    if (!Array.isArray(items) || !Number.isSafeInteger(total) || total < 0) {
      throw new Error(`${title}列表格式不正确`)
    }
    expectedTotal ??= total
    if (total !== expectedTotal) throw new Error(`${title}列表已变化，请重试`)
    for (const row of items) {
      if (!isValidRow(kind, row)) throw new Error(`${title}记录格式不正确`)
      if (ids.has(row.id)) throw new Error(`${title}分页数据重复，请重试`)
      ids.add(row.id)
      rows.push(row)
    }
    if (rows.length === total) return rows
    if (!items.length || rows.length > total) throw new Error(`${title}列表不完整`)
  }
}

export function useLocationList<K extends LocationKind>(kind: K, enabled: boolean) {
  const navigate = useNavigate()
  const [rows, setRows] = useState<LocationRow[K][]>()
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    const { signal } = controller
    loadLocations(kind, signal).then((items) => {
      if (!signal.aborted) setRows(items)
    }).catch((reason) => {
      if (signal.aborted) return
      if (reason instanceof ApiError && reason.status === 401) {
        navigate('/login', { replace: true })
        return
      }
      setError(reason instanceof Error ? reason.message : '请求失败')
    })
    return () => controller.abort()
  }, [kind, enabled, attempt, navigate])

  function retry() {
    setError('')
    setAttempt((current) => current + 1)
  }

  return { rows, error, retry }
}
