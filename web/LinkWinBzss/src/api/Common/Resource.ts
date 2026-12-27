import { api } from '@/api'
import { businessRoot } from './Paths'
import type { FormValues } from '@/types/Common/Resource'

type Endpoint = { apiRoot?: string; path: string }
export function resourcePath(resource: Endpoint) {
  return (resource.apiRoot ?? businessRoot) + resource.path
}

export function loadResourcePage<T>(path: string, params: URLSearchParams, signal: AbortSignal) {
  return api<{ items: T[]; total: number }>(path + '?' + params.toString(), { signal })
}

export function deleteResource(resource: Endpoint, id: number) {
  return api<void>(resourcePath(resource) + '/' + id, { method: 'DELETE' })
}

export function saveResource(resource: Endpoint, id: number | undefined, body: FormValues) {
  const path = resourcePath(resource)
  return api<number>(id === undefined ? path : path + '/' + id, {
    method: id === undefined ? 'POST' : 'PUT',
    body: JSON.stringify(body)
  })
}
