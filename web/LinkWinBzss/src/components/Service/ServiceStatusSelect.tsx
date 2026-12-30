import { useEffect, useState } from 'react'
import { Select, type SelectProps } from 'antd'
import { useNavigate } from 'react-router-dom'
import { ApiError } from '@/api'
import { loadServiceStatuses } from '@/api/Base/Serv6Status'
import type { Serv6Status } from '@/types/Base/Serv6Status'
import { useServiceText } from '@/i18n/serviceLanguage'
import useLanguage from '@shared/i18n/useLanguage'
import useFeeName from '@/components/useFeeName'

type Props = Omit<SelectProps<number>, 'onChange'> & {
  kindId: number
  serviceId: number
  typeId?: number | undefined
  onChange?: (id: number | null) => void
}

export default function ServiceStatusSelect({
  kindId,
  serviceId,
  typeId,
  onChange,
  value,
  ...props
}: Props) {
  const text = useServiceText()
  const { ui } = useLanguage()
  const { feeOption } = useFeeName()
  const navigate = useNavigate()
  const [rows, setRows] = useState<Serv6Status[]>()
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    loadServiceStatuses(kindId)
      .then((items) => {
        if (active) setRows(items)
      })
      .catch((error) => {
        if (!active) return
        if (error instanceof ApiError && error.status === 401)
          void navigate('/login', { replace: true })
        else setFailed(true)
      })
    return () => {
      active = false
    }
  }, [kindId, navigate, attempt])

  const options = rows?.flatMap((row) => {
    if (typeId !== undefined && (row.isFinished || (row.servTypeId && row.servTypeId !== typeId)))
      return []
    if (row.servItemId !== 0 && row.servItemId !== serviceId) return []
    const { label, searchText } = feeOption(row)
    const object = text(row.objectType === 2 ? 'Serv6Status.Container' : 'Serv6Status.Order')
    return [
      {
        value: row.id,
        label: [label || row.statuss, object, label && row.statuss].filter(Boolean).join(' · '),
        searchText: [searchText, object, row.statuss].join(' ')
      }
    ]
  })
  return (
    <Select<number>
      {...props}
      allowClear
      showSearch={{ optionFilterProp: 'searchText' }}
      placeholder={failed ? text('Serv4ItemCost.StatusRetry') : text('Serv4ItemCost.Unrestricted')}
      options={options}
      loading={!rows && !failed}
      status={failed ? 'error' : undefined}
      notFoundContent={
        failed
          ? text('Serv4ItemCost.StatusRetry')
          : rows
            ? ui('Button.Empty')
            : ui('Message.LoadingHint')
      }
      onOpenChange={(open) => {
        if (open && failed) {
          setFailed(false)
          setAttempt((n) => n + 1)
        }
      }}
      value={value ?? undefined}
      onChange={(id) => onChange?.(id ?? null)}
    />
  )
}
