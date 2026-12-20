import useLanguage from '@shared/i18n/useLanguage'
import { loadAll } from '@/api/loadAll'
import { useEffect, useEffectEvent, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { message } from 'antd'
import { ApiError } from '@/api'

const codeLimit = 50

type SupplierType = {
  id: number
  itemCode: string
  displayName: string
  names: Record<string, string>
}

class SupplierListChanged extends Error {}
async function loadSupplierTypeItems(signal: AbortSignal) {
  signal.throwIfAborted()
  const items = await loadAll<SupplierType>('/base/api/basc/options/SuppType', undefined, signal)
  if (new Set(items.map((item) => item.id)).size !== items.length) throw new SupplierListChanged()
  const codes = new Set<string>()
  return items.filter((item) => {
    const code = item.itemCode?.trim()
    if (!code || code.length > codeLimit || codes.has(code)) return false
    codes.add(code)
    return true
  })
}

export function useSupplierTypes(enabled: boolean) {
  const {
    langCode,
    defaultCode,
    reference: { text }
  } = useLanguage()
  const showError = useEffectEvent((error: unknown) =>
    message.error(
      error instanceof SupplierListChanged
        ? text('FeeItem.SupplierChanged')
        : error instanceof Error
          ? error.message
          : text('FeeItem.SupplierFailed')
    )
  )
  const navigate = useNavigate()
  const [reload, setReload] = useState(0)
  const [items, setItems] = useState<SupplierType[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    loadSupplierTypeItems(controller.signal)
      .then((rows) => {
        if (controller.signal.aborted) return
        setItems(rows)
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setFailed(true)
        if (error instanceof ApiError && error.status === 401)
          void navigate('/login', { replace: true })
        else showError(error)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [reload, navigate, enabled])

  const options = items.map((item) => {
    const code = item.itemCode.trim()
    const name =
      item.names[langCode] || item.names[defaultCode] || item.names.zh || item.displayName
    return {
      value: code,
      label: name || code,
      search: [code, ...Object.values(item.names)].filter(Boolean).join(' ')
    }
  })
  return {
    options,
    loading,
    failed,
    retry: () => {
      setLoading(true)
      setFailed(false)
      setReload((count) => count + 1)
    }
  }
}
