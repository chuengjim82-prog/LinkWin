import { useEffectEvent, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Form, Input, Switch, Select, message } from 'antd'
import EditorDrawer from '@shared/components/EditorDrawer'
import drawer from '@shared/components/EditorDrawer.module.css'
import ContinueAdding from '@shared/components/ContinueAdding'
import useLanguage from '@shared/i18n/useLanguage'
import { api, ApiError } from '@/api'
import { loadAll } from '@/api/loadAll'
import { clearSession } from '@/session'
import type { Row } from './types'
const authzTypes = [
  { value: 0, label: 'EXPORT' },
  { value: 1, label: 'IMPORT' },
  { value: 2, label: 'IMPORT/EXPORT' }
]
const authzExps = [
  { value: 1, label: 'Single Time' },
  { value: 2, label: 'Multi Time' }
]
type Option = { value: number; label: string }
type FormValues = {
  consigneeId?: number
  custPortId?: number
  authzNo?: string
  begDate?: string
  endDate?: string
  authzTypei?: number
  authzExpi?: number
  isActived?: boolean
  remark?: string
}

function today() {
  return new Date().toISOString().slice(0, 10)
}

export default function Editor({
  editing,
  onClose,
  onSaved
}: {
  editing: Row | null
  onClose: () => void
  onSaved: () => void
}) {
  const {
    ui,
    actionName,
    reference: { text }
  } = useLanguage()
  const navigate = useNavigate()
  const [failure, setFailure] = useState('')
  const [keepAdding, setKeepAdding] = useState(false)
  const [formSession, setFormSession] = useState(0)
  const [saving, setSaving] = useState(false)
  const optionsFailed = useEffectEvent(() => text('ConsigneeNo.OptionsFailed'))
  const [consignees, setConsignees] = useState<Option[]>([])
  const [ports, setPorts] = useState<Option[]>([])
  useEffect(() => {
    let cancelled = false
    Promise.all([
      loadAll<{ id: number; code: string; nameEn: string }>('/bzss/api/base/consignee'),
      loadAll<{ id: number; code: string; nameEn: string }>('/bzss/api/base/supp-cust-port')
    ])
      .then(([consigneeRows, portRows]) => {
        if (cancelled) return
        setConsignees(
          consigneeRows.map((item) => ({
            value: item.id,
            label: `${item.code} ${item.nameEn}`.trim()
          }))
        )
        setPorts(
          portRows.map((item) => ({ value: item.id, label: `${item.code} ${item.nameEn}`.trim() }))
        )
      })
      .catch((error: unknown) => {
        if (!cancelled) message.error(error instanceof Error ? error.message : optionsFailed())
      })
    return () => {
      cancelled = true
    }
  }, [editing])

  async function save(values: FormValues) {
    if (saving) return
    const body = {
      consigneeId: values.consigneeId,
      custPortId: values.custPortId,
      authzNo: values.authzNo?.trim() ?? '',
      begDate: `${values.begDate}T00:00:00`,
      endDate: `${values.endDate}T00:00:00`,
      authzTypei: values.authzTypei,
      authzExpi: values.authzExpi,
      remark: values.remark?.trim() ? values.remark.trim() : null,
      isActived: Boolean(values.isActived)
    }
    setFailure('')
    setSaving(true)
    try {
      await api(
        editing ? `/bzss/api/base/consignee-no/${editing.id}` : '/bzss/api/base/consignee-no',
        {
          method: editing ? 'PUT' : 'POST',
          body: JSON.stringify(body)
        }
      )
      message.success(ui('Message.Saved'))
      if (!keepAdding) onClose()
      if (keepAdding) setFormSession((n) => n + 1)
      // 服务端补全收件人、口岸及授权类型文本。
      onSaved()
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        clearSession()
        void navigate('/login', { replace: true })
        return
      }
      setFailure(error instanceof Error ? error.message : ui('Message.SaveFailed'))
    } finally {
      setSaving(false)
    }
  }

  const initialValues: FormValues = editing
    ? {
        consigneeId: editing.consigneeId,
        custPortId: editing.custPortId,
        authzNo: editing.authzNo,
        begDate: editing.begDate?.slice(0, 10),
        endDate: editing.endDate?.slice(0, 10),
        authzTypei: editing.authzTypei,
        authzExpi: editing.authzExpi,
        isActived: editing.isActived,
        remark: editing.remark ?? ''
      }
    : {
        authzTypei: 1,
        authzExpi: 2,
        isActived: true,
        begDate: today(),
        endDate: today()
      }

  return (
    <EditorDrawer
      mobileDrawer
      showBack
      title={actionName(ui(editing ? 'Button.Edit' : 'Button.Create'), text('ConsigneeNo.Title'))}
      formId="consignee-no-form"
      saving={saving}
      error={failure}
      onCancel={onClose}
      footerStart={
        !editing && (
          <ContinueAdding checked={keepAdding} onChange={setKeepAdding} disabled={saving} />
        )
      }
    >
      <Form<FormValues>
        key={formSession}
        id="consignee-no-form"
        layout="vertical"
        colon={false}
        labelAlign="start"
        size="large"
        disabled={saving}
        scrollToFirstError={{ focus: true }}
        className={drawer.fields + ' ' + drawer.stacked}
        initialValues={initialValues}
        onFinish={(values) => void save(values)}
      >
        <Form.Item
          name="consigneeId"
          label={text('ConsigneeNo.Consignee')}
          rules={[
            {
              required: true,
              message: ui('Form.SelectNamed', { name: text('ConsigneeNo.Consignee') })
            }
          ]}
        >
          <Select
            showSearch={{ optionFilterProp: 'label' }}
            options={consignees}
            placeholder={ui('Form.SelectNamed', { name: text('ConsigneeNo.Consignee') })}
          />
        </Form.Item>
        <Form.Item
          name="custPortId"
          label={text('ConsigneeNo.CustPort')}
          rules={[
            {
              required: true,
              message: ui('Form.SelectNamed', { name: text('ConsigneeNo.CustPort') })
            }
          ]}
        >
          <Select
            showSearch
            optionFilterProp="label"
            options={ports}
            placeholder={ui('Form.SelectNamed', { name: text('ConsigneeNo.CustPort') })}
          />
        </Form.Item>
        <Form.Item
          name="authzNo"
          label={text('ConsigneeNo.AuthzNo')}
          rules={[
            { required: true, message: ui('Form.Fill', { name: text('ConsigneeNo.AuthzNo') }) }
          ]}
        >
          <Input dir="auto" maxLength={50} />
        </Form.Item>
        <Form.Item
          name="authzTypei"
          label={text('ConsigneeNo.AuthzType')}
          rules={[
            {
              required: true,
              message: ui('Form.SelectNamed', { name: text('ConsigneeNo.AuthzType') })
            }
          ]}
        >
          <Select options={authzTypes} />
        </Form.Item>
        <Form.Item
          name="begDate"
          label={text('ConsigneeNo.BegDate')}
          rules={[
            {
              required: true,
              message: ui('Form.SelectNamed', { name: text('ConsigneeNo.BegDate') })
            }
          ]}
        >
          <Input type="date" />
        </Form.Item>
        <Form.Item
          name="endDate"
          label={ui('Form.EndDate')}
          rules={[
            { required: true, message: ui('Form.SelectNamed', { name: ui('Form.EndDate') }) }
          ]}
        >
          <Input type="date" />
        </Form.Item>
        <Form.Item
          name="authzExpi"
          label={text('ConsigneeNo.AuthzExp')}
          rules={[
            {
              required: true,
              message: ui('Form.SelectNamed', { name: text('ConsigneeNo.AuthzExp') })
            }
          ]}
        >
          <Select options={authzExps} />
        </Form.Item>
        <Form.Item name="isActived" label={ui('Button.Enable')} valuePropName="checked">
          <Switch />
        </Form.Item>
        <Form.Item name="remark" label={text('ConsigneeNo.Remark')}>
          <Input.TextArea dir="auto" rows={3} maxLength={2000} />
        </Form.Item>
      </Form>
    </EditorDrawer>
  )
}
