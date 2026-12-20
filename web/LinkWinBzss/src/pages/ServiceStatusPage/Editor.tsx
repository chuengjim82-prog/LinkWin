import useLanguage from '@shared/i18n/useLanguage'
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
import { objects } from '../OrderStatusPage/options'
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
  const { ui } = useLanguage()
  const [form] = Form.useForm<Values>()
  const [service, setService] = useState(item)
  const [again, setAgain] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [failure, setFailure] = useState('')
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
                (status.servKindId == null || status.servKindId === service.servKindId) &&
                !used.has(status.id))
          )
        )
      })
      .catch((reason) => {
        if (ctrl.signal.aborted) return
        if (reason instanceof ApiError && reason.status === 401)
          void navigate('/login', { replace: true })
        else setFailure(reason instanceof Error ? reason.message : '状态加载失败，请重试')
      })
    return () => ctrl.abort()
  }, [service, row, attempt, navigate])
  function label(status: OrderStatus) {
    const object = objects.find((o) => o.value === status.objectType)?.label
    const scope =
      status.servTypeId == null
        ? '全部子类'
        : types.find((t) => t.id === status.servTypeId)?.displayName || '#' + status.servTypeId
    return [
      status.displayName,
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
      title={row ? '编辑产品服务状态' : '新增产品服务状态'}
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
        labelAlign="start"
        labelCol={{ flex: '88px' }}
        wrapperCol={{ flex: 'auto' }}
        disabled={saving}
        scrollToFirstError={{ focus: true }}
        onFinish={(values) => void handleSave(values)}
      >
        <div className={styles.fields}>
          <Form.Item label="基础服务" name="servItemId" rules={[{ required: true }]}>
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
            label="业务状态"
            name="defStatusId"
            rules={[{ required: true, message: '请选择业务状态' }]}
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
            <Alert type="info" title="当前基础服务没有可关联的业务状态" />
          ) : (
            <p className={local.hint}>可选择适用于当前业务类型且尚未关联的二级业务状态。</p>
          )}
        </div>
        <FormSection title={ui('Form.Settings')} defaultOpen={!!row?.remark}>
          <div className={styles.fields}>
            <Form.Item name="remark" label="备注">
              <Input.TextArea rows={3} maxLength={255} />
            </Form.Item>
          </div>
        </FormSection>
      </Form>
    </EditorDrawer>
  )
}
