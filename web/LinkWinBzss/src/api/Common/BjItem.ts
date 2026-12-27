import { api } from '@/api'

export function createBjItems<T extends { id: number }>(path: string, rows: Omit<T, 'id'>[]) {
  return api<T[]>(path + '/batch', { method: 'POST', body: JSON.stringify(rows) })
}

export async function saveBjItems<T extends { id: number }>(
  path: string,
  editing: T | undefined,
  rows: Omit<T, 'id'>[]
) {
  if (editing) {
    await api<void>(path + '/' + editing.id, { method: 'PUT', body: JSON.stringify(rows[0]) })
    return [{ ...editing, ...rows[0] }]
  }
  const saved = await createBjItems<T>(path, rows)
  return saved.sort((a, b) => b.id - a.id)
}
