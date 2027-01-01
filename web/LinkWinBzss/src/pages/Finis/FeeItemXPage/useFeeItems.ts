import { useServiceText } from '@/i18n/serviceLanguage'
import useLanguage from '@shared/i18n/useLanguage'
import { useState } from 'react'
import { message } from 'antd'
import { useNavigate } from 'react-router-dom'
import { ApiError } from '@/api'
import { deleteFeeItemX, viewPath } from '@/api/Finis/FeeItemX'
import { usePagedList } from '@/components/usePagedList'
import type { FeeItemX } from '@/types/Finis/FeeItemX'

export function useFeeItems(kindId: number, serviceId?: number, subtypeId?: number) {
  const text = useServiceText()
  const { ui } = useLanguage()
  const filters = new URLSearchParams({ servKindId: String(kindId) })
  if (serviceId !== undefined) filters.set('servItemId', String(serviceId))
  if (subtypeId !== undefined) filters.set('servTypeId', String(subtypeId))
  const list = usePagedList<FeeItemX>(
    viewPath,
    filters.toString(),
    viewPath + '?' + filters.toString()
  )
  const [editing, setEditing] = useState<FeeItemX | null>()
  const navigate = useNavigate()
  async function handleDelete(row: FeeItemX) {
    try {
      await deleteFeeItemX(row.id)
      message.success(text('FeeItem.Removed'))
      list.syncPage()
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401)
        void navigate('/login', { replace: true })
      else message.error(reason instanceof Error ? reason.message : ui('Message.DeleteRetry'))
    }
  }
  const wrongService = list.rows.some(
    (row) => row.servKindId !== kindId || (serviceId !== undefined && row.servItemId !== serviceId)
  )
  const wrongType = list.rows.some(
    (row) =>
      !Array.isArray(row.servTypeIds) ||
      row.isCommon !== (row.servTypeIds.length === 0) ||
      (subtypeId !== undefined && !row.isCommon && !row.servTypeIds.includes(subtypeId))
  )
  return {
    list,
    editing,
    setEditing,
    handleDelete,
    error: wrongService
      ? text('Serv3Name.WrongService', { name: text('FeeItemX.Title') })
      : wrongType
        ? text('FeeItemX.RemovedType')
        : list.error
  }
}
