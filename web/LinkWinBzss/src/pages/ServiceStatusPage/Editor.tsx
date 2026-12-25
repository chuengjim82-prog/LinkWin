import { useStatusLanguage } from '../OrderStatusPage/options'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert, Button, Form, Input, Select, message } from 'antd'
import EditorDrawer from '@shared/components/EditorDrawer'
import styles from '@shared/components/EditorDrawer.module.css'
import ContinueAdding from '@shared/components/ContinueAdding'
import FormSection from '@shared/components/FormSection'
import { ApiError } from '@/api'
import { loadLinked, loadServiceStatuses, saveServiceStatus } from '@/api/serviceStatus'
import type { ServiceStatus } from '@/types/serviceStatus'
import type { OrderStatus, StatusScope } from '@/types/orderStatus'
import { typeLabel, type ServiceItem } from '../serviceItemCatalog'
import local from './index.module.css'

type Values = { servItemId: number; defStatusId: number; remark?: string }
type Props = {
  item: ServiceItem
  items: ServiceItem[]
  types: StatusScope[]
  row: ServiceStatus | null
  onClose: () => void
  onSaved: (id: number) => void
}

export default function Editor({ item, items, types, row, onClose, onSaved }: Props) {
  const { ui, text, objects, name, scopeName } = useStatusLanguage()
  const [form] = Form.useForm<Values>()
  const [service, setService] = useState(item)
  const [again, setAgain] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [failureReason, setFailure] = useState<string | null>('')
  const failure = failureReason ?? text('ServiceStatus.LoadFailed')
  const [options, setOptions] = useState<OrderStatus[]>()
  const [attempt, setAttempt] = useState(0)
  const navigate = useNavigate()
  const busy = useRef(false)
  useEffect(() => {
    const ctrl = new AbortController()
    Promise.all([loadServiceStatuses(ctrl.signal), loadLinked(service.id, ctrl.signal)])
      .then(([all, linked]) => {
        if (ctrl.signal.aborted) return
        const used = new Set(linked.filter((x) => x.id !== row?.id).map((x) => x.defStatusId))
        setOptions(
          all.filter(
            (status) =>
              (row?.defStatusId === status.id && row.servItemId === service.id) ||
              (status.statusLevel === 2 &&
                status.isActived &&
                (!status.servKindId || status.servKindId === service.servKindId) &&
                !used.has(status.id))
          )
        )
      })
      .catch((reason) => {
        if (ctrl.signal.aborted) return
        if (reason instanceof ApiError && reason.status === 401)
          void navigate('/login', { replace: true })
        else setFailure(reason instanceof Error ? reason.message : null)
      })
    return () => ctrl.abort()
  }, [service, row, attempt, navigate])
  function label(status: OrderStatus) {
    const object = objects.find((o) => o.value === status.objectType)?.label
    const scope = !status.servTypeId
      ? text('OrderStatus.AllSubtypes')
      : scopeName(types, status.servTypeId)
    return [
      name(status.names, status.displayName || status.statuss),
      status.statuss,
      object,
      scope,
      status.isActived ? '' : ui('Form.Disabled')
    ]
      .filter(Boolean)
      .join(' · ')
  }
  async function handleSave(values: Values) {
    if (busy.current || !options?.some((o) => o.id === values.defStatusId)) return
    busy.current = true
    setSaving(true)
    setError('')
    try {
      await saveServiceStatus(row?.id, {
        servItemId: service.id,
        defStatusId: values.defStatusId,
        remark: values.remark?.trim() || null
      })
      message.success(ui('Message.Saved'))
      const remaining = options.filter((x) => x.id !== values.defStatusId)
      const keep = again && !row && remaining.length > 0
      onSaved(keep ? item.id : service.id)
      if (keep) {
        setOptions(remaining)
        form.resetFields(['defStatusId', 'remark'])
      } else onClose()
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
  return (
    <EditorDrawer
      mobileDrawer
      title={row ? text('ServiceStatus.Edit') : text('ServiceStatus.Create')}
      onCancel={onClose}
      saving={saving}
      error={error}
      submit={
        <Button
          type="primary"
          htmlType="submit"
          form="service-status-form"
          loading={saving}
          disabled={!ready}
        >
          {ui('Button.Save')}
        </Button>
      }
      footerStart={!row && <ContinueAdding checked={again} onChange={setAgain} disabled={saving} />}
    >
      <Form<Values>
        id="service-status-form"
        form={form}
        initialValues={row ?? { servItemId: item.id }}
        colon={false}
        layout="vertical"
        disabled={saving}
        scrollToFirstError={{ focus: true }}
        onFinish={(values) => void handleSave(values)}
      >
        <div className={styles.fields}>
          <Form.Item
            label={text('ServiceStatus.Service')}
            name="servItemId"
            rules={[
              {
                required: true,
                message: ui('Form.SelectNamed', { name: text('ServiceStatus.Service') })
              }
            ]}
          >
            <Select
              showSearch={{ optionFilterProp: 'label' }}
              options={items.map((s) => ({
                value: s.id,
                label: typeLabel(s),
                disabled: s.isActived === false
              }))}
              onChange={(id: number) => {
                const target = items.find((s) => s.id === id)
                if (!target || target.id === service.id) return
                setOptions(undefined)
                setService(target)
                setFailure('')
                setError('')
                form.setFieldValue('defStatusId', undefined)
              }}
            />
          </Form.Item>
          <Form.Item
            label={text('ServiceStatus.Business')}
            name="defStatusId"
            rules={[{ required: true, message: text('ServiceStatus.Choose') }]}
          >
            <Select
              placeholder={ui('Form.StatusSearch')}
              loading={!options && !failure}
              disabled={!ready || saving}
              showSearch={{ optionFilterProp: 'label' }}
              options={options?.map((s) => ({ value: s.id, label: label(s) })) ?? []}
            />
          </Form.Item>
          {failure ? (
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
          ) : options && !ready ? (
            <Alert type="info" title={text('ServiceStatus.NoOptions')} />
          ) : (
            <p className={local.hint}>{text('ServiceStatus.Hint')}</p>
          )}
        </div>
        <FormSection
          expandText={text('OrderStatus.Expand')}
          collapseText={text('OrderStatus.Collapse')}
          title={ui('Form.Settings')}
          defaultOpen={!!row?.remark}
        >
          <div className={styles.fields}>
            <Form.Item name="remark" label={text('OrderStatus.Remark')}>
              <Input.TextArea rows={3} maxLength={255} />
            </Form.Item>
          </div>
        </FormSection>
      </Form>
    </EditorDrawer>
  )
}
