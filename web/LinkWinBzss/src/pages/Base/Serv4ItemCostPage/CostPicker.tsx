import { Alert, Button, Select, message } from 'antd'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ApiError } from '@/api'
import { availableCosts, addCosts } from '@/api/Base/Serv4ItemCost'
import type { Choice } from '@/types/Finis/FeeItemX'

import { useServiceText } from '@/i18n/serviceLanguage'
import useLanguage from '@shared/i18n/useLanguage'
import FeePicker from '@/components/Service/FeePicker'
import type { ServiceItem } from '@/types/Base/ServiceCatalog'
import styles from './CostPicker.module.css'

type Props = {
  payTypes: { value: number; label: string; searchText: string }[] | undefined
  service: ServiceItem
  onClose: () => void
  onSaved: () => void
}
export default function CostPicker({ payTypes, service, onClose, onSaved }: Props) {
  const text = useServiceText()
  const { ui } = useLanguage()
  const navigate = useNavigate()
  const { id: servItemId, servKindId } = service
  const [options, setOptions] = useState<Choice[]>()
  const [selected, setSelected] = useState<number[]>([])
  const [payType, setPayType] = useState<number | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [failure, setFailure] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const busy = useRef(false)
  useEffect(() => {
    const ctrl = new AbortController()
    availableCosts({ servKindId, servItemId }, ctrl.signal)
      .then((rows) => {
        if (!ctrl.signal.aborted) setOptions(rows)
      })
      .catch((reason) => {
        if (ctrl.signal.aborted) return
        if (reason instanceof ApiError && reason.status === 401)
          void navigate('/login', { replace: true })
        else setFailure(reason instanceof Error ? reason.message : text('Serv4ItemCost.Failed'))
      })
    return () => ctrl.abort()
  }, [servKindId, servItemId, attempt, navigate, text])
  async function confirm() {
    if (payType === null || !selected.length || busy.current) return
    busy.current = true
    setSaving(true)
    setError('')
    try {
      await addCosts({ servKindId, servItemId, feeItemIds: selected, payType })
      message.success(ui('Message.Saved'))
      onSaved()
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401)
        void navigate('/login', { replace: true })
      else setError(reason instanceof Error ? reason.message : ui('Message.SaveRetry'))
    } finally {
      busy.current = false
      setSaving(false)
    }
  }
  const label = text('Serv4ItemCost.payType')
  return (
    <FeePicker
      compact
      title={'新增产品服务费用 · ' + service.servKindDisplayName + ' / ' + service.displayName}
      baseId={servItemId}
      options={options}
      selected={selected}
      onChange={setSelected}
      onClose={onClose}
      onConfirm={() => void confirm()}
      confirmDisabled={payType === null}
      saving={saving}
      error={error}
      loadError={
        failure && (
          <Alert
            type="error"
            title={failure}
            action={
              <Button
                onClick={() => {
                  setFailure('')
                  setAttempt((n) => n + 1)
                }}
              >
                {ui('Button.TryAgain')}
              </Button>
            }
          />
        )
      }
    >
      <Select<number>
        options={payTypes}
        loading={!payTypes}
        disabled={saving || !payTypes}
        showSearch={{ optionFilterProp: 'searchText' }}
        notFoundContent={ui('Button.Empty')}
        className={styles.pay}
        aria-label={label}
        aria-required
        prefix={
          <span>
            {label} <span className="lw-required-mark">*</span>
          </span>
        }
        placeholder="本次勾选项目共用"
        value={payType}
        onChange={setPayType}
      />
    </FeePicker>
  )
}
