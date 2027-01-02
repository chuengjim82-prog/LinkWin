import { useServiceText } from '@/i18n/serviceLanguage'
import useLanguage from '@shared/i18n/useLanguage'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert, Button, Form, Input, InputNumber, Select, Switch, message } from 'antd'
import EditorDrawer from '@shared/components/EditorDrawer'
import styles from '@shared/components/EditorDrawer.module.css'
import { ApiError } from '@/api'
import type { Choice, FeeItemX } from '@/types/Finis/FeeItemX'
import { loadLinked, loadFees, createFeeItems, saveFeeItemX } from '@/api/Finis/FeeItemX'
import useFeeName from '@/components/useFeeName'
import type { ServiceItem } from '@/types/Base/ServiceCatalog'
import { typeLabel } from '@/components/Service/serviceItemCatalog'
import FeePicker from '@/components/Service/FeePicker'
import local from './index.module.css'

type Values = {
  servItemId?: number
  feeItemId: number
  sortIndex: number
  remark?: string
}
type Props = {
  item: ServiceItem
  services: ServiceItem[]
  subtypes: ServiceItem[]
  subtypeId: number | undefined
  row: FeeItemX | null
  onClose: () => void
  onSaved: () => void
}

export default function Editor({
  item,
  services,
  subtypes,
  subtypeId,
  row,
  onClose,
  onSaved
}: Props) {
  const text = useServiceText()
  const { ui, actionName, reference } = useLanguage()
  const { feeOption } = useFeeName()
  const [form] = Form.useForm<Values>()
  const [isCommon, setCommon] = useState(row?.isCommon ?? subtypeId === undefined)
  const [typeIds, setTypeIds] = useState<number[]>(
    row?.servTypeIds ?? (subtypeId ? [subtypeId] : [])
  )
  const validScope = isCommon || typeIds.length > 0
  const sameScope =
    row?.isCommon === isCommon &&
    (isCommon ||
      (row.servTypeIds.length === typeIds.length &&
        typeIds.every((id) => row.servTypeIds.includes(id))))
  const [selected, setSelected] = useState<number[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [failure, setFailure] = useState('')
  const [baseId, setBaseId] = useState(row?.servItemId ?? (item.id > 0 ? item.id : 0))
  const [fees, setFees] = useState<Choice[]>()
  const options = useMemo(() => {
    return fees?.filter(
      (fee) =>
        fee.isActived ||
        (row?.feeItemId === fee.id &&
          row.servKindId === item.servKindId &&
          sameScope &&
          row.servItemId === baseId)
    )
  }, [fees, baseId, row, sameScope, item.servKindId])
  const [attempt, setAttempt] = useState(0)
  const navigate = useNavigate()
  const busy = useRef(false)
  useEffect(() => {
    const ctrl = new AbortController()
    Promise.all([loadFees(ctrl.signal), loadLinked(item.servKindId, ctrl.signal)])
      .then(([all, records]) => {
        if (ctrl.signal.aborted) return
        // 同一业务类型跨子类和基础服务排重，编辑时排除自身。
        const used = new Set(
          records
            .filter((x) => x.servKindId === item.servKindId && x.id !== row?.id)
            .map((x) => x.feeItemId)
        )
        setFees(all.filter((fee) => !used.has(fee.id)))
        if (!row) setSelected((ids) => ids.filter((id) => !used.has(id)))
      })
      .catch((reason) => {
        if (ctrl.signal.aborted) return
        if (reason instanceof ApiError && reason.status === 401)
          void navigate('/login', { replace: true })
        else setFailure(reason instanceof Error ? reason.message : text('Serv4ItemCost.Failed'))
      })
    return () => ctrl.abort()
  }, [item.servKindId, row, attempt, navigate, text])
  useEffect(() => {
    if (!row) return
    const current: unknown = form.getFieldValue('feeItemId')
    if (current && options && !options.some((fee) => fee.id === current))
      form.setFieldValue('feeItemId', undefined)
  }, [options, form, row])
  async function handleSave(values?: Values) {
    if (row && !values) return
    const ids = values ? [values.feeItemId] : selected
    if (busy.current || !validScope || !options || !ids.length) return
    const available = new Set(options.map((x) => x.id))
    if (ids.some((id) => !available.has(id))) return
    busy.current = true
    setSaving(true)
    setError('')
    try {
      const input = {
        isCommon,
        servTypeIds: isCommon ? [] : typeIds,
        servKindId: item.servKindId,
        servItemId: baseId,
        remark: values?.remark?.trim() || null
      }
      if (row && values) {
        await saveFeeItemX(row.id, {
          ...input,
          feeItemId: values.feeItemId,
          sortIndex: values.sortIndex
        })
      } else await createFeeItems({ ...input, feeItemIds: ids })
      message.success(row ? ui('Message.Saved') : text('FeeItemX.Added', { count: ids.length }))
      onSaved()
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
  const commonSwitch = (
    <Switch
      aria-label={text('FeeItemX.isCommon')}
      checked={isCommon}
      onChange={(checked) => {
        setCommon(checked)
        setError('')
      }}
    />
  )
  const typeSelect = (
    <Select<number[]>
      aria-label={text('Serv2Type.Title')}
      aria-required="true"
      mode="multiple"
      maxTagCount="responsive"
      allowClear
      className={local.types}
      placeholder={text('FeeItemX.SelectTypes')}
      showSearch={{ optionFilterProp: 'label' }}
      options={subtypes
        .filter((s) => s.isActived !== false || typeIds.includes(s.id))
        .map((s) => ({
          value: s.id,
          label: typeLabel(s)
        }))}
      value={typeIds}
      onChange={(ids) => {
        setTypeIds(ids)
        setError('')
      }}
    />
  )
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
        confirmDisabled={!validScope}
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
      >
        <div className={local.scope}>
          <span>
            {item.servKindDisplayName} · {text('FeeItemX.isCommon')}
          </span>
          {commonSwitch}
        </div>
        {!isCommon && <div className={local.subtypes}>{typeSelect}</div>}
      </FeePicker>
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
          disabled={!ready || !validScope}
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
          servItemId: row?.servItemId || undefined
        }}
        colon={false}
        layout="vertical"
        disabled={saving}
        scrollToFirstError={{ focus: true }}
        onFinish={(values) => void handleSave(values)}
      >
        <div className={styles.fields + ' ' + styles.stacked}>
          <Form.Item label={item.servKindDisplayName + ' · ' + text('FeeItemX.isCommon')}>
            {commonSwitch}
          </Form.Item>
          {!isCommon && (
            <Form.Item required label={text('Serv2Type.Title')}>
              {typeSelect}
            </Form.Item>
          )}
          <Form.Item label={text('Serv4ItemCost.servItemId')} name="servItemId">
            <Select
              allowClear
              placeholder={item.servKindDisplayName + ' / ' + ui('Fee.None')}
              showSearch={{ optionFilterProp: 'label' }}
              loading={!fees && !failure}
              disabled={saving || !fees}
              options={services.map((s) => ({
                value: s.id,
                label: [s.displayName, s.code].filter(Boolean).join(' · '),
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
            label={reference.text('FeeItem.sortIndex')}
            name="sortIndex"
            rules={[
              {
                required: true,
                type: 'integer',
                min: 0,
                max: 255,
                message: text('FeeItemX.SortRange')
              }
            ]}
          >
            <InputNumber className={local.sort} min={0} max={255} />
          </Form.Item>
          <Form.Item name="remark" label={reference.text('FeeItem.remark')}>
            <Input.TextArea rows={3} maxLength={255} />
          </Form.Item>
        </div>
      </Form>
    </EditorDrawer>
  )
}
