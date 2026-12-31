import { useServiceText } from '@/i18n/serviceLanguage'
import useLanguage from '@shared/i18n/useLanguage'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert, Button, Form, Input, InputNumber, Select, message } from 'antd'
import EditorDrawer from '@shared/components/EditorDrawer'
import styles from '@shared/components/EditorDrawer.module.css'
import { ApiError } from '@/api'
import type { Choice, BaseService, FeeItemX } from '@/types/Finis/FeeItemX'
import {
  loadLinked,
  loadBaseServices,
  loadFees,
  createFeeItems,
  saveFeeItemX
} from '@/api/Finis/FeeItemX'
import useFeeName from '@/components/useFeeName'
import type { ServiceItem } from '@/types/Base/ServiceCatalog'
import { typeLabel } from '@/components/Service/serviceItemCatalog'
import FeePicker from '@/components/Service/FeePicker'
import local from './index.module.css'

type Values = {
  servTypeId?: number
  servItemId?: number
  feeItemId: number
  sortIndex: number
  remark?: string
}
type Props = {
  item: ServiceItem
  items: ServiceItem[]
  row: FeeItemX | null
  onClose: () => void
  onSaved: (id: number) => void
}

export default function Editor({ item, items, row, onClose, onSaved }: Props) {
  const text = useServiceText()
  const { ui, actionName } = useLanguage()
  const { feeOption, feeName } = useFeeName()
  const [form] = Form.useForm<Values>()
  const [service, setService] = useState(item)
  const [selected, setSelected] = useState<number[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [failure, setFailure] = useState('')
  const [services, setServices] = useState<BaseService[]>([])
  const [baseId, setBaseId] = useState(row?.servItemId ?? 0)
  const [fees, setFees] = useState<Choice[]>()
  const [linked, setLinked] = useState<Pick<FeeItemX, 'servItemId' | 'feeItemId'>[]>([])
  const options = useMemo(() => {
    const used = new Set(linked.filter((x) => x.servItemId === baseId).map((x) => x.feeItemId))
    return fees?.filter(
      (fee) =>
        !used.has(fee.id) &&
        (fee.isActived ||
          (row?.feeItemId === fee.id && row.servTypeId === service.id && row.servItemId === baseId))
    )
  }, [fees, linked, baseId, row, service.id])
  const [attempt, setAttempt] = useState(0)
  const navigate = useNavigate()
  const busy = useRef(false)
  useEffect(() => {
    const ctrl = new AbortController()
    Promise.all([
      loadFees(ctrl.signal),
      loadLinked(service.servKindId, service.id, ctrl.signal),
      loadBaseServices(service.servKindId, ctrl.signal)
    ])
      .then(([all, records, baseServices]) => {
        if (ctrl.signal.aborted) return
        setServices(baseServices.filter((x) => x.servKindId === service.servKindId))
        setLinked(records.filter((x) => x.id !== row?.id))
        setFees(all)
      })
      .catch((reason) => {
        if (ctrl.signal.aborted) return
        if (reason instanceof ApiError && reason.status === 401)
          void navigate('/login', { replace: true })
        else setFailure(reason instanceof Error ? reason.message : text('Serv4ItemCost.Failed'))
      })
    return () => ctrl.abort()
  }, [service, row, attempt, navigate, text])
  useEffect(() => {
    if (!row) return
    const current: unknown = form.getFieldValue('feeItemId')
    if (current && options && !options.some((fee) => fee.id === current))
      form.setFieldValue('feeItemId', undefined)
  }, [options, form, row])
  async function handleSave(values?: Values) {
    if (row && !values) return
    const ids = values ? [values.feeItemId] : selected
    if (busy.current || !options || !ids.length) return
    const available = new Set(options.map((x) => x.id))
    if (ids.some((id) => !available.has(id))) return
    busy.current = true
    setSaving(true)
    setError('')
    try {
      const input = {
        servTypeId: service.id,
        servKindId: service.servKindId,
        servItemId: baseId,
        sortIndex: values?.sortIndex ?? 0,
        remark: values?.remark?.trim() || null
      }
      if (row && values) await saveFeeItemX(row.id, { ...input, feeItemId: values.feeItemId })
      else await createFeeItems({ ...input, feeItemIds: ids })
      message.success(row ? ui('Message.Saved') : '已新增' + ids.length + '项费用')
      onSaved(service.id)
      onClose()
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401)
        void navigate('/login', { replace: true })
      else setError(reason instanceof Error ? reason.message : ui('Message.SaveRetry'))
    } finally {
      busy.current = false
      setSaving(false)
    }
  }
  const ready = !!options?.length
  const loadError = failure && (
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
  if (!row)
    return (
      <FeePicker
        compact
        title={actionName(ui('Button.Create'), text('FeeItemX.Title'))}
        baseId={baseId}
        services={services}
        onServiceChange={(id) => {
          setBaseId(id)
          setSelected([])
          setError('')
        }}
        options={options}
        selected={selected}
        onChange={setSelected}
        onConfirm={() => void handleSave()}
        onClose={onClose}
        saving={saving}
        error={error}
        loadError={loadError}
      />
    )
  return (
    <EditorDrawer
      mobileDrawer
      title={actionName(ui('Button.Edit'), text('FeeItemX.Title'))}
      onCancel={onClose}
      saving={saving}
      error={error}
      submit={
        <Button
          type="primary"
          htmlType="submit"
          form="fee-item-x-form"
          loading={saving}
          disabled={!ready}
        >
          {ui('Button.Save')}
        </Button>
      }
    >
      <Form<Values>
        id="fee-item-x-form"
        form={form}
        initialValues={{
          ...row,
          servTypeId: item.id || undefined,
          servItemId: row?.servItemId || undefined
        }}
        colon={false}
        layout="vertical"
        disabled={saving}
        scrollToFirstError={{ focus: true }}
        onFinish={(values) => void handleSave(values)}
      >
        <div className={styles.fields + ' ' + styles.stacked}>
          <Form.Item label="业务子类" name="servTypeId">
            <Select
              allowClear
              placeholder={item.servKindDisplayName + ' / 未指定'}
              showSearch={{ optionFilterProp: 'label' }}
              options={items.map((s) => ({
                value: s.id,
                label: typeLabel(s),
                disabled: s.isActived === false
              }))}
              onChange={(id: number | undefined) => {
                const target =
                  id === undefined ? { ...item, id: 0 } : items.find((s) => s.id === id)
                if (!target || target.id === service.id) return
                setFees(undefined)
                if (target.servKindId !== service.servKindId) {
                  setBaseId(0)
                  form.setFieldValue('servItemId', undefined)
                }
                setService(target)
                setFailure('')
                setError('')
              }}
            />
          </Form.Item>
          <Form.Item label="基础服务" name="servItemId">
            <Select
              allowClear
              placeholder={service.servKindDisplayName + ' / 未指定'}
              showSearch={{ optionFilterProp: 'label' }}
              loading={!fees && !failure}
              disabled={saving || !fees}
              options={services.map((s) => ({
                value: s.id,
                label: [feeName(s), s.code].filter(Boolean).join(' · '),
                disabled: s.isActived === false
              }))}
              onChange={(id: number | undefined) => {
                setBaseId(id ?? 0)
                setError('')
              }}
            />
          </Form.Item>
          <Form.Item
            label={text('Serv4ItemCost.feeItemId')}
            name="feeItemId"
            rules={[{ required: true, message: text('FeeItem.Select') }]}
          >
            <Select
              placeholder={text('FeeItem.Search')}
              loading={!options && !failure}
              disabled={!ready || saving}
              showSearch={{ optionFilterProp: 'searchText' }}
              options={options?.map(feeOption) ?? []}
            />
          </Form.Item>
          {loadError ||
            (options && !ready && <Alert type="info" title={text('FeeItem.NoOptions')} />)}
          <Form.Item
            label="排序"
            name="sortIndex"
            rules={[
              {
                required: true,
                type: 'integer',
                min: 0,
                max: 255,
                message: '请输入 0 至 255 的整数'
              }
            ]}
          >
            <InputNumber className={local.sort} min={0} max={255} />
          </Form.Item>
          <Form.Item name="remark" label="备注">
            <Input.TextArea rows={3} maxLength={255} />
          </Form.Item>
        </div>
      </Form>
    </EditorDrawer>
  )
}
