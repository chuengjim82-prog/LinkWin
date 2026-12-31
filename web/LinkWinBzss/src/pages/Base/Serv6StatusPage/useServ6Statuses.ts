import { useListState } from '@shared/hooks/ListHistory'
import { useStatusLanguage } from './options'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { message } from 'antd'
import { usePagedList } from '@/components/usePagedList'
import { ApiError } from '@/api'
import { deleteStatus, loadScopes, statusPath } from '@/api/Base/Serv6Status'
import type { Serv6Status, StatusOptions } from '@/types/Base/Serv6Status'
export default function useServ6Statuses() {
  const { ui, text } = useStatusLanguage()
  const [level, setLevel] = useListState('status-level', 0)
  const [itemId, setItemId] = useListState<number | undefined>('status-item', undefined)
  const [selectedType, setTypeId] = useListState<number | undefined>('status-type', undefined)
  const [options, setOptions] = useState<StatusOptions>()
  const [selectedKind, setKindId] = useListState<number | undefined>('status-kind', undefined)
  const kindId =
    options?.kinds.find((kind) => kind.id === selectedKind)?.id ?? options?.kinds[0]?.id
  const items = options?.items.filter((item) => item.servKindId === kindId) ?? []
  const types = options?.types.filter((type) => type.servKindId === kindId) ?? []
  const typeId = selectedType === 0 ? 0 : types.find((type) => type.id === selectedType)?.id
  const filters = new URLSearchParams()
  if (kindId) filters.set('servKindId', String(kindId))
  if (level) filters.set('statusLevel', String(level))
  if (itemId !== undefined) filters.set('servItemId', String(itemId))
  if (typeId !== undefined) filters.set('servTypeId', String(typeId))
  const list = usePagedList<Serv6Status>(statusPath, options ? filters.toString() : null)
  const [editing, setEditing] = useState<Serv6Status | null>()
  const [errorReason, setError] = useState<string | null>('')
  const error = errorReason ?? text('Serv6Status.LoadFailed')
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
  async function handleDelete(row: Serv6Status) {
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
    kindId,
    setKindId,
    types,
    typeId,
    setTypeId,
    items,
    itemId,
    setItemId,
    editing,
    setEditing,
    options,
    error,
    setError,
    setAttempt,
    handleDelete
  }
}
