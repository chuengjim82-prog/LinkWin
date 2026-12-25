import { useStatusLanguage } from '../OrderStatusPage/options'
import { useEffect, useState } from 'react'
import { message } from 'antd'
import { useNavigate } from 'react-router-dom'
import { ApiError } from '@/api'
import { deleteServiceStatus, loadServiceTypes, viewPath } from '@/api/serviceStatus'
import { usePagedList } from '@/components/usePagedList'
import type { ServiceStatus } from '@/types/serviceStatus'
import type { StatusScope } from '@/types/orderStatus'

export function useServiceTypes() {
  const { text } = useStatusLanguage()
  const [types, setTypes] = useState<StatusScope[]>([])
  const [errorReason, setError] = useState<string | null>('')
  const error = errorReason ?? text('ServiceStatus.SubtypeFailed')
  const [version, setVersion] = useState(0)
  const navigate = useNavigate()
  useEffect(() => {
    const ctrl = new AbortController()
    loadServiceTypes(ctrl.signal)
      .then((data) => {
        if (!ctrl.signal.aborted) setTypes(data)
      })
      .catch((reason) => {
        if (ctrl.signal.aborted) return
        if (reason instanceof ApiError && reason.status === 401)
          void navigate('/login', { replace: true })
        else setError(reason instanceof Error ? reason.message : null)
      })
    return () => ctrl.abort()
  }, [version, navigate])
  return {
    types,
    error,
    retry: () => {
      setError('')
      setVersion((n) => n + 1)
    }
  }
}

export function useServiceStatuses(id: number) {
  const { ui, text } = useStatusLanguage()
  const list = usePagedList<ServiceStatus>(viewPath, 'servItemId=' + id)
  const [editing, setEditing] = useState<ServiceStatus | null>()
  const navigate = useNavigate()
  async function handleDelete(row: ServiceStatus) {
    try {
      await deleteServiceStatus(row.id)
      message.success(text('ServiceStatus.Unlinked'))
      list.syncPage()
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401)
        void navigate('/login', { replace: true })
      else message.error(reason instanceof Error ? reason.message : ui('Message.DeleteRetry'))
    }
  }
  const mismatch = list.rows.some((row) => row.servItemId !== id)
  return {
    list,
    editing,
    setEditing,
    handleDelete,
    error: mismatch ? text('ServiceStatus.Mismatch') : list.error
  }
}
