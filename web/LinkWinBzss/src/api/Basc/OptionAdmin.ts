import { message } from 'antd'
import { api } from '@/api'
import { optionsCache } from '@/api/Common/OptionCache'
import type { OptionApi, Row } from '@shared/optionManagement/types'

const path = (kind: boolean) => '/base/api/basc/option-' + (kind ? 'kind' : 'item')

async function write<T>(url: string, method: string, data?: unknown) {
  try {
    const result = await api<T>(url, { method, ...(data ? { body: JSON.stringify(data) } : {}) })
    optionsCache.invalidate('/base/api/basc/option/')
    return result
  } catch (error) {
    if (error instanceof Error) message.error(error.message)
    throw error
  }
}

export const optionAdmin: OptionApi = {
  loadRows({ page, size, keyword }, kindId) {
    const params = new URLSearchParams({ page: String(page), size: String(size), keyword })
    if (kindId !== undefined) params.set('kindId', String(kindId))
    return api<{ items: Row[]; total: number }>(
      path(kindId === undefined) + '?' + params.toString()
    )
  },
  async saveOption(id, data) {
    const url = path('kindCode' in data)
    if (!id) return write<number>(url, 'POST', data)
    await write<void>(url + '/' + id, 'PUT', data)
    return id
  },
  deleteOption(kind, id) {
    return write<void>(path(kind) + '/' + id, 'DELETE')
  }
}
