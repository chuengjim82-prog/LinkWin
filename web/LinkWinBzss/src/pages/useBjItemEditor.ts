import { api } from '@/api'
import { useLocation, useNavigate } from 'react-router-dom'

export default function useBjItemEditor<T extends { id: number }>(parent: string, items: T[]) {
  const { pathname, state } = useLocation()
  const navigate = useNavigate()
  const base = parent + '/items/'
  const adding = pathname === base + 'new'
  const id = pathname.startsWith(base)
    ? pathname.slice(base.length).match(/^(\d+)\/edit$/)?.[1]
    : undefined
  const row = id ? items.find((item) => item.id === Number(id)) : undefined
  const open = (suffix: string) => navigate(base + suffix, { state: { quoteParent: parent } })
  function close() {
    if (state?.quoteParent === parent) navigate(-1)
    else navigate(parent, { replace: true })
  }
  return {
    active: adding || !!id,
    missing: !!id && !row,
    row,
    close,
    add: () => open('new'),
    edit: (item: T) => open(item.id + '/edit')
  }
}

export async function saveBjItem<T extends { remark: string | null }>(
  path: string,
  editingId: number | undefined,
  body: T
) {
  const result = await api<number>(editingId ? path + '/' + editingId : path, {
    method: editingId ? 'PUT' : 'POST',
    body: JSON.stringify(body)
  })
  const id = editingId ?? result
  if (!Number.isSafeInteger(id) || id <= 0) return
  return { ...body, id, remark: body.remark ?? '' }
}
