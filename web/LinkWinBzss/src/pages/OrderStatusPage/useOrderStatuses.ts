import { useStatusLanguage } from './options'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { message } from 'antd'
import { usePagedList } from '@/components/usePagedList'
import { ApiError } from '@/api'
import { deleteStatus, loadScopes, statusPath } from '@/api/orderStatus'
import type { OrderStatus, StatusOptions } from '@/types/orderStatus'
export default function useOrderStatuses() {
  const { ui, text } = useStatusLanguage()
  const [level, setLevel] = useState(0)
  const list = usePagedList<OrderStatus>(statusPath, level ? 'statusLevel=' + level : '')
  const [editing, setEditing] = useState<OrderStatus | null>()
  const [options, setOptions] = useState<StatusOptions>()
  const [errorReason, setError] = useState<string | null>('')
  const error = errorReason ?? text('OrderStatus.LoadFailed')
  const [attempt, setAttempt] = useState(0)
  const navigate = useNavigate()
  useEffect(() => {
    const ctrl = new AbortController()
    loadScopes(ctrl.signal)
      .then((result) => {
        if (!ctrl.signal.aborted) setOptions(result)
      })
      .catch((e) => {
        if (ctrl.signal.aborted) return
        if (e instanceof ApiError && e.status === 401) void navigate('/login', { replace: true })
        else setError(e instanceof Error ? e.message : null)
      })
    return () => ctrl.abort()
  }, [attempt, navigate])
  async function handleDelete(row: OrderStatus) {
    try {
      await deleteStatus(row.id)
      message.success(ui('Message.Deleted'))
      list.syncPage()
      setAttempt((n) => n + 1)
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) void navigate('/login', { replace: true })
      else message.error(e instanceof Error ? e.message : ui('Message.DeleteRetry'))
    }
  }
  return {
    list,
    level,
    setLevel,
    editing,
    setEditing,
    options,
    error,
    setError,
    setAttempt,
    handleDelete
  }
}
