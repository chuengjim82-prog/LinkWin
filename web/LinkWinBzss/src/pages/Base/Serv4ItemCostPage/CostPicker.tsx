import { PlusOutlined } from '@ant-design/icons'
import NewFeeDrawer from '@/components/Resource/NewFeeDrawer'
import { createFeeItems } from '@/api/Finis/FeeItemX'
import { Alert, Button, Select, message } from 'antd'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ApiError } from '@/api'
import { availableCosts, addCosts } from '@/api/Base/Serv4ItemCost'
import type { Choice } from '@/types/Finis/FeeItemX'

import { useServiceText } from '@/i18n/serviceLanguage'
import useLanguage from '@shared/i18n/useLanguage'
import FeePicker from '@/components/Service/FeePicker'
import ServiceStatusSelect from '@/components/Service/ServiceStatusSelect'
import type { ServiceItem } from '@/types/Base/ServiceCatalog'
import styles from './CostPicker.module.css'

type Props = {
  payTypes: { value: number; label: string; searchText: string }[] | undefined
  service: ServiceItem
  services: ServiceItem[]
  onClose: () => void
  onLinked: () => void
  onSaved: () => void
}
export default function CostPicker({
  payTypes,
  service: tab,
  services,
  onClose,
  onLinked,
  onSaved
}: Props) {
  const text = useServiceText()
  const { ui, actionName } = useLanguage()
  const [targetId, setTargetId] = useState(services[0]?.id ?? tab.id)
  const service = services.find((item) => item.id === targetId) ?? tab
  const navigate = useNavigate()
  const { id: servItemId, servKindId } = service
  const [options, setOptions] = useState<Choice[]>()
  const [selected, setSelected] = useState<number[]>([])
  const [servStatusId, setServStatusId] = useState<number | null>(null)
  const [payType, setPayType] = useState<number | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [failure, setFailure] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [creating, setCreating] = useState(false)
  const [pending, setPending] = useState<{ id: number; name: string }[]>([])
  const [linking, setLinking] = useState(false)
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
  async function linkFees() {
    if (busy.current || !pending.length) return
    busy.current = true
    setLinking(true)
    setError('')
    try {
      const feeItemIds = pending.map((fee) => fee.id)
      await createFeeItems({
        servKindId,
        servItemId,
        isCommon: true,
        servTypeIds: [],
        feeItemIds,
        remark: null
      })
      setPending([])
      setSelected((ids) => [...new Set([...ids, ...feeItemIds])])
      setOptions(undefined)
      setFailure('')
      setAttempt((n) => n + 1)
      onLinked()
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401)
        void navigate('/login', { replace: true })
      else setError(reason instanceof Error ? reason.message : ui('Message.SaveRetry'))
    } finally {
      busy.current = false
      setLinking(false)
    }
  }
  async function confirm() {
    if (payType === null || !selected.length || busy.current) return
    busy.current = true
    setSaving(true)
    setError('')
    try {
      await addCosts({ servKindId, servItemId, feeItemIds: selected, payType, servStatusId })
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
      title={
        actionName(ui('Button.Create'), text('Serv4ItemCost.Title')) +
        ' · ' +
        service.servKindDisplayName +
        (services.length ? '' : ' / ' + service.displayName)
      }
      baseId={servItemId}
      options={options}
      selected={selected}
      onChange={setSelected}
      onClose={onClose}
      onConfirm={() => void confirm()}
      confirmDisabled={payType === null}
      beforeCancel={
        <Button
          icon={<PlusOutlined aria-hidden />}
          disabled={saving || linking}
          onClick={() => setCreating(true)}
        >
          {ui('Fee.Create')}
        </Button>
      }
      saving={saving || linking}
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
      {creating && (
        <NewFeeDrawer
          onClose={() => setCreating(false)}
          onCreated={(id, name, active) => {
            if (active) setPending((rows) => [...rows, { id, name }])
            else message.info(ui('Fee.Inactive'))
          }}
        />
      )}
      {pending.length > 0 && (
        <Alert
          className={styles.link}
          type="info"
          title={ui('Fee.LinkScope', {
            fees: pending.map((fee) => fee.name).join(' / '),
            service: service.displayName
          })}
          action={
            <Button size="small" loading={linking} onClick={() => void linkFees()}>
              {ui('Fee.Link')}
            </Button>
          }
        />
      )}
      {services.length > 0 && (
        <Select<number>
          className={styles.pay}
          aria-label={text('Serv4ItemCost.servItemId')}
          prefix={text('Serv4ItemCost.servItemId')}
          value={servItemId}
          disabled={saving || linking || creating || pending.length > 0}
          options={services.map((item) => ({ value: item.id, label: item.displayName }))}
          onChange={(id) => {
            setTargetId(id)
            setServStatusId(null)
            setSelected([])
            setOptions(undefined)
            setFailure('')
            setError('')
          }}
        />
      )}
      <Select<number>
        options={payTypes}
        loading={!payTypes}
        disabled={saving || linking || !payTypes}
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
        placeholder={text('Serv4ItemCost.BatchPay')}
        value={payType}
        onChange={setPayType}
      />
      <ServiceStatusSelect
        className={styles.pay}
        aria-label={text('Serv4ItemCost.servStatusId')}
        prefix={text('Serv4ItemCost.servStatusId')}
        kindId={servKindId}
        serviceId={servItemId}
        disabled={saving || linking}
        value={servStatusId}
        onChange={setServStatusId}
      />
    </FeePicker>
  )
}
