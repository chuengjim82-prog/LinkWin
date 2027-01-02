import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Form, Input, InputNumber, Select, Switch, message } from 'antd'
import ContinueAdding from '@shared/components/ContinueAdding'
import EditorDrawer from '@shared/components/EditorDrawer'
import styles from '@shared/components/EditorDrawer.module.css'
import { useEditGuard } from '@shared/hooks/useEditGuard'
import useLanguage from '@shared/i18n/useLanguage'
import { ApiError } from '@/api'
import { saveDlvStation } from '@/api/Base/DlvStation'
import type { DlvStation, DlvStationInput } from '@/types/Base/DlvStation'
import { useDeliveryOptions } from './useDeliveryOptions'

type Props = {
  row: DlvStation | null
  routes: { value: number; label: string; search: string }[]
  defaultRoute: number | undefined
  onClose: () => void
  onSaved: () => void
}

export default function StationEditor({ row, routes, defaultRoute, onClose, onSaved }: Props) {
  const {
    ui,
    reference: { text }
  } = useLanguage()
  const [form] = Form.useForm<DlvStationInput>()
  const routeId = Form.useWatch<number | undefined>('dlvRouteId', form)
  const stations = useDeliveryOptions({ kind: 'stations', id: routeId })
  const [again, setAgain] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const busy = useRef(false)
  const guard = useEditGuard(onClose, row)
  const navigate = useNavigate()

  async function handleSave({
    dlvRouteId,
    cityStationId,
    sortIndex,
    isActived,
    remark
  }: DlvStationInput) {
    if (busy.current) return
    busy.current = true
    setSaving(true)
    setError('')
    try {
      await saveDlvStation(row?.id, {
        dlvRouteId,
        cityStationId,
        sortIndex,
        isActived,
        remark: remark?.trim() || null
      })
      guard.clear()
      message.success(ui('Message.Saved'))
      onSaved()
      if (!row && again) {
        form.resetFields()
        form.setFieldValue('dlvRouteId', dlvRouteId)
      } else onClose()
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) void navigate('/login', { replace: true })
      else setError(e instanceof ApiError ? e.message : ui('Message.SaveRetry'))
    } finally {
      busy.current = false
      setSaving(false)
    }
  }
  return (
    <EditorDrawer
      mobileDrawer
      formId="dlv-station-editor"
      title={text(row ? 'DlvStation.Edit' : 'DlvStation.Create')}
      saving={saving}
      error={error}
      onCancel={guard.cancel}
      footerStart={!row && <ContinueAdding checked={again} onChange={setAgain} disabled={saving} />}
    >
      <Form
        id="dlv-station-editor"
        form={form}
        layout="vertical"
        colon={false}
        disabled={saving}
        initialValues={row ?? { dlvRouteId: defaultRoute, sortIndex: 0, isActived: true }}
        onValuesChange={(changed) => {
          guard.mark()
          setError('')
          if ('dlvRouteId' in changed) form.setFieldValue('cityStationId', undefined)
        }}
        onFinish={(values) => void handleSave(values)}
        scrollToFirstError={{ focus: true }}
      >
        <div className={styles.fields + ' ' + styles.stacked}>
          <Form.Item
            name="dlvRouteId"
            label={text('DlvStation.dlvRouteId')}
            rules={[
              {
                required: true,
                type: 'enum',
                enum: routes.map((x) => x.value),
                message: text('DlvStation.InvalidRoute')
              }
            ]}
            extra={!routes.length && text('DlvStation.NoRoutes')}
          >
            <Select
              showSearch={{ optionFilterProp: 'search' }}
              options={routes}
              disabled={saving || !routes.length}
              placeholder={text('DlvStation.RouteSearch')}
            />
          </Form.Item>
          <Form.Item
            name="cityStationId"
            label={text('DlvStation.cityStationId')}
            rules={[
              {
                required: true,
                type: 'enum',
                enum: stations.options?.map((x) => x.value) ?? [],
                message: text('DlvStation.InvalidStation')
              }
            ]}
            extra={stations.options?.length === 0 && text('DlvStation.NoStations')}
          >
            <Select
              key={routeId}
              showSearch={{ optionFilterProp: 'search' }}
              options={stations.options}
              placeholder={text(routeId ? 'DlvStation.StationSearch' : 'DlvStation.ChooseRoute')}
              loading={!!routeId && !stations.options && !stations.error}
              labelRender={({ label }) =>
                label ?? row?.station?.displayName ?? ui('Message.LoadingHint')
              }
              disabled={saving || !stations.options?.length}
            />
          </Form.Item>
          {stations.error && (
            <div role="alert">
              {stations.error}
              <Button type="link" onClick={stations.retry}>
                {ui('Button.TryAgain')}
              </Button>
            </div>
          )}
          <Form.Item
            name="sortIndex"
            label={text('DlvStation.sortIndex')}
            rules={[
              { required: true, message: ui('Form.Enter', { name: text('DlvStation.sortIndex') }) }
            ]}
          >
            <InputNumber
              min={-2147483648}
              max={2147483647}
              precision={0}
              style={{ width: '100%' }}
            />
          </Form.Item>
          <Form.Item
            name="isActived"
            label={text('DlvStation.isActived')}
            valuePropName="checked"
            className={styles.toggle}
          >
            <Switch />
          </Form.Item>
          <Form.Item name="remark" label={text('DlvStation.remark')}>
            <Input.TextArea rows={3} maxLength={2000} />
          </Form.Item>
        </div>
      </Form>
    </EditorDrawer>
  )
}
