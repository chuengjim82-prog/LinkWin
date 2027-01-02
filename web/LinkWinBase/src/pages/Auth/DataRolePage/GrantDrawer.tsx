import { scopeOptions } from '@/pages/Crud/scopeOptions'
import useLanguage, { getLanguage } from '@shared/i18n/useLanguage'
import { useEffect, useState } from 'react'
import {
  Alert,
  Button,
  Checkbox,
  DatePicker,
  Drawer,
  Empty,
  Form,
  Input,
  Modal,
  Popconfirm,
  Select,
  Space,
  Spin,
  Switch,
  Tabs,
  TreeSelect,
  message
} from 'antd'
import dayjs, { type Dayjs } from 'dayjs'
import type { DataRoleDto } from '@/types/Auth/DataRole'
import type { Grants, Member, Option, Rule, RuleBatch } from '@/types/Auth/DataGrant'
import { loadGrants, removeGrant, saveGrant, saveRules } from '@/api/Auth/DataGrant'
import ResourceTree from './ResourceTree'
import { resourceTree, selections } from './resourceSelection'
import styles from './index.module.css'

const label = (options: Option[], id: number) =>
  options.find((o) => o.value === id)?.label ??
  getLanguage().reference.text('DataRole.Invalid', { id })
const optionsFor = (data: Grants, scope: number) =>
  scope === 5
    ? data.companies
    : scope === 6
      ? data.departments
      : scope === 7
        ? data.employees
        : undefined
type Row = Member | Rule
interface Values {
  authUserId: number
  begDate?: Dayjs
  endDate?: Dayjs
  dataInfoId: number
  resourceIds: number[]
  scopeType: number
  isActived: boolean
  remark?: string
  ids?: number[]
  childrenIds?: number[]
}
const errorText = (error: unknown) =>
  error instanceof Error ? error.message : getLanguage().ui('Message.OperationFailed')

export default function GrantDrawer({
  role,
  initialTab,
  onClose
}: {
  role: DataRoleDto
  initialTab: 'rules' | 'members'
  onClose: () => void
}) {
  const {
    reference: { text },
    ui
  } = useLanguage()

  const scopes = scopeOptions(text)
  const [data, setData] = useState<Grants>()
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)
  const [members, setMembers] = useState(initialTab === 'members')
  const [editing, setEditing] = useState<Row>()
  const [busy, setBusy] = useState(false)
  const [review, setReview] = useState<RuleBatch>()
  const [saveError, setSaveError] = useState('')
  const batch = !members && editing?.id === 0
  const required = [{ required: true, message: ui('Form.Select') }]
  const [form] = Form.useForm<Values>()
  const scope = Form.useWatch('scopeType', form)
  const ids = Form.useWatch('ids', form)
  useEffect(() => {
    const controller = new AbortController()
    loadGrants(role.id, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setData(result)
      })
      .catch((e: unknown) => {
        if (!controller.signal.aborted) setError(errorText(e))
      })
    return () => controller.abort()
  }, [role.id, reload])
  function refresh() {
    setReview(undefined)
    setSaveError('')
    setEditing(undefined)
    setError('')
    setData(undefined)
    setReload((x) => x + 1)
  }
  async function applyBatch() {
    if (!review || busy || data?.readOnlyReason) return
    setBusy(true)
    try {
      const count = await saveRules(role.id, review)
      message.success(text('DataRole.Saved', { count }))
      refresh()
    } catch (e) {
      setReview(undefined)
      setSaveError(errorText(e))
    } finally {
      setBusy(false)
    }
  }
  async function commit(row: Row, remove = false) {
    if (busy || data?.readOnlyReason) return
    setBusy(true)
    try {
      if (remove) await removeGrant(role.id, row)
      else await saveGrant(role.id, row)
      message.success(remove ? text('DataRole.Removed') : ui('Message.SavedShort'))
      refresh()
    } catch (e) {
      message.error(errorText(e))
    } finally {
      setBusy(false)
    }
  }
  function open(row: Row) {
    setEditing(row)
    form.resetFields()
    if ('authUserId' in row) {
      form.setFieldsValue({
        ...(row.authUserId ? { authUserId: row.authUserId } : {}),
        ...(row.begDate ? { begDate: dayjs(row.begDate) } : {}),
        ...(row.endDate ? { endDate: dayjs(row.endDate) } : {})
      })
    } else {
      const active = row.targets.filter((t) => t.isActived !== false)
      form.setFieldsValue({
        ...(row.dataInfoId ? { dataInfoId: row.dataInfoId } : {}),
        scopeType: row.scopeType,
        isActived: row.isActived,
        ids: active.map((t) => t.targetDataId),
        childrenIds: active.filter((t) => t.includeChildren).map((t) => t.targetDataId),
        remark: row.remark ?? ''
      })
    }
  }
  function submit(v: Values) {
    if (!editing) return
    const id = editing.id
    if (members) {
      if (v.begDate && v.endDate && v.begDate.isAfter(v.endDate, 'day'))
        return message.error(text('DataRole.Dates'))
      return commit({
        id,
        authUserId: v.authUserId,
        begDate: v.begDate?.format('YYYY-MM-DD') ?? null,
        endDate: v.endDate?.format('YYYY-MM-DD') ?? null
      })
    }
    const rule = {
      scopeType: v.scopeType,
      isActived: v.isActived,
      remark: v.remark ?? '',
      targets: (v.ids ?? []).map((targetDataId) => ({
        targetDataId,
        includeChildren: v.scopeType === 6 && Boolean(v.childrenIds?.includes(targetDataId))
      }))
    }
    if (batch && data) {
      setReview({ ...rule, resources: selections(v.resourceIds, v.scopeType, data.rules) })
      return
    }
    return commit({ ...rule, id, dataInfoId: v.dataInfoId })
  }
  const targets = data && optionsFor(data, scope)
  const rows: Row[] = data ? (members ? data.members : data.rules) : []
  return (
    <Drawer
      open
      size={760}
      title={role.roleName + ' · ' + text('DataRole.Authorization')}
      onClose={() => {
        if (!busy) onClose()
      }}
    >
      {!role.isActived && <Alert type="warning" message={text('DataRole.Inactive')} />}
      {data?.readOnlyReason && <Alert type="info" title={data.readOnlyReason} />}
      {error ? (
        <Alert
          type="error"
          message={error}
          action={<Button onClick={refresh}>{ui('Button.TryAgain')}</Button>}
        />
      ) : !data ? (
        <Spin />
      ) : (
        <>
          <Tabs
            activeKey={members ? 'members' : 'rules'}
            items={[
              {
                key: 'rules',
                label: text('RolePermission.Scope') + ' (' + data.rules.length + ')',
                disabled: busy
              },
              {
                key: 'members',
                label: text('RolePermission.Members') + ' (' + data.members.length + ')',
                disabled: busy
              }
            ]}
            onChange={(key) => {
              setMembers(key === 'members')
              setEditing(undefined)
            }}
          />
          {saveError && (
            <Alert
              type="error"
              message={saveError}
              action={<Button onClick={refresh}>{ui('Button.Reload')}</Button>}
            />
          )}
          <Button
            disabled={busy || !!data.readOnlyReason}
            type="primary"
            onClick={() =>
              open(
                members
                  ? { id: 0, authUserId: 0 }
                  : { id: 0, dataInfoId: 0, scopeType: 1, isActived: true, targets: [] }
              )
            }
          >
            {members ? text('RolePermission.AddMember') : text('DataRole.Batch')}
          </Button>
          <Form
            form={form}
            layout="vertical"
            hidden={!editing}
            onFinish={(values) => {
              void submit(values)
            }}
            disabled={busy}
            className={styles.editor}
          >
            {members ? (
              <>
                <Form.Item name="authUserId" label={text('DataRole.AppUser')} rules={required}>
                  <Select
                    showSearch
                    optionFilterProp="label"
                    options={data.users}
                    placeholder={text('DataRole.SelectUser')}
                  />
                </Form.Item>
                <Space wrap>
                  {(['begDate', 'endDate'] as const).map((key) => (
                    <Form.Item
                      key={key}
                      name={key}
                      label={
                        key === 'begDate'
                          ? text('RolePermission.Start')
                          : text('RolePermission.End')
                      }
                    >
                      <DatePicker placeholder={text('RolePermission.Unlimited')} />
                    </Form.Item>
                  ))}
                </Space>
              </>
            ) : (
              <>
                {batch ? (
                  <Form.Item
                    name="resourceIds"
                    label={text('DataRole.Resource')}
                    rules={[
                      { type: 'array', required: true, min: 1, message: text('DataRole.Required') }
                    ]}
                  >
                    <ResourceTree data={data} scope={scope} />
                  </Form.Item>
                ) : (
                  <Form.Item name="dataInfoId" label={text('DataRole.Resource')} rules={required}>
                    <TreeSelect
                      showSearch
                      treeDefaultExpandAll
                      treeNodeFilterProp="title"
                      fieldNames={{ value: 'key' }}
                      treeData={resourceTree(data)}
                      placeholder={text('DataRole.SelectResource')}
                    />
                  </Form.Item>
                )}
                <Form.Item name="scopeType" label={text('DataRole.Scope')} rules={required}>
                  <Select
                    options={scopes}
                    onChange={() => form.setFieldsValue({ ids: [], childrenIds: [] })}
                  />
                </Form.Item>
                {targets && (
                  <Form.Item name="ids" label={text('DataRole.Targets')} rules={required}>
                    <Select mode="multiple" optionFilterProp="label" options={targets} />
                  </Form.Item>
                )}
                {scope === 6 && Boolean(ids?.length) && (
                  <Form.Item name="childrenIds" label={text('DataRole.Children')}>
                    <Checkbox.Group
                      options={data.departments.filter((d) => ids?.includes(d.value))}
                    />
                  </Form.Item>
                )}
                <Form.Item name="remark" label={text('DataRole.remark')}>
                  <Input maxLength={255} />
                </Form.Item>
                <Form.Item
                  name="isActived"
                  label={text('DataRole.isActived')}
                  valuePropName="checked"
                >
                  <Switch />
                </Form.Item>
              </>
            )}
            <Space>
              <Button type="primary" htmlType="submit" loading={busy}>
                {batch ? text('RolePermission.Review') : ui('Button.Save')}
              </Button>
              <Button onClick={() => setEditing(undefined)}>{ui('Button.Cancel')}</Button>
            </Space>
          </Form>
          {review && (
            <BatchReview
              data={data}
              batch={review}
              busy={busy}
              onCancel={() => {
                if (!busy) setReview(undefined)
              }}
              onSave={() => {
                void applyBatch()
              }}
            />
          )}
          {!rows.length && !editing && (
            <Empty description={members ? text('DataRole.NoMembers') : text('DataRole.NoScopes')} />
          )}
          {rows.map((row) => (
            <div className={styles.row} key={row.id}>
              {'authUserId' in row ? (
                <div>
                  <strong>{label(data.users, row.authUserId)}</strong>
                  <div>
                    {text('RolePermission.Period', {
                      start: row.begDate?.slice(0, 10) || text('RolePermission.Unlimited'),
                      end: row.endDate?.slice(0, 10) || text('RolePermission.Unlimited')
                    })}
                  </div>
                </div>
              ) : (
                <div>
                  <strong>{label(data.resources, row.dataInfoId)}</strong> ·{' '}
                  {label(scopes, row.scopeType)} {!row.isActived && text('DataRole.Disabled')}
                  <div>
                    {row.targets
                      .map(
                        (t) =>
                          label(optionsFor(data, row.scopeType) ?? [], t.targetDataId) +
                          (t.includeChildren ? text('RolePermission.Children') : '') +
                          (t.isActived === false ? text('DataRole.Disabled') : '')
                      )
                      .join('、')}
                  </div>
                  {row.remark}
                </div>
              )}
              <Space>
                <Button disabled={busy || !!data.readOnlyReason} onClick={() => open(row)}>
                  {ui('Button.Edit')}
                </Button>
                <Popconfirm
                  disabled={busy || !!data.readOnlyReason}
                  title={text('DataRole.Remove')}
                  onConfirm={() => {
                    void commit(row, true)
                  }}
                >
                  <Button danger disabled={busy || !!data.readOnlyReason}>
                    {text('RolePermission.Remove')}
                  </Button>
                </Popconfirm>
              </Space>
            </div>
          ))}
        </>
      )}
    </Drawer>
  )
}

function BatchReview({
  data,
  batch,
  busy,
  onSave,
  onCancel
}: {
  data: Grants
  batch: RuleBatch
  busy: boolean
  onSave: () => void
  onCancel: () => void
}) {
  const {
    reference: { text },
    ui
  } = useLanguage()

  const scopes = scopeOptions(text)
  const replaced = batch.resources.filter((r) => r.expectedRuleId > 0).length
  const targets = optionsFor(data, batch.scopeType) ?? []
  function describe(rule: Rule | RuleBatch) {
    return [
      rule.isActived ? text('DataRole.isActived') : text('RolePermission.Disabled'),
      ...rule.targets.map(
        (t) =>
          label(targets, t.targetDataId) +
          (t.includeChildren ? text('RolePermission.Children') : '') +
          (t.isActived === false ? text('DataRole.Disabled') : '')
      ),
      rule.remark
    ]
      .filter(Boolean)
      .join(' · ')
  }
  return (
    <Modal
      open
      title={text('DataRole.Confirm')}
      onCancel={onCancel}
      onOk={onSave}
      confirmLoading={busy}
      okText={text('RolePermission.Confirm')}
      cancelText={text('RolePermission.Back')}
    >
      <p>
        <strong>{label(scopes, batch.scopeType)}</strong> · {describe(batch)}
      </p>
      <Alert
        type={replaced ? 'warning' : 'info'}
        message={text('DataRole.Count', { added: batch.resources.length - replaced, replaced })}
        description={text('DataRole.Explanation')}
      />
      <div className={styles.review}>
        {batch.resources.map((r) => {
          const old = data.rules.find((x) => x.id === r.expectedRuleId)
          return (
            <div key={r.dataInfoId}>
              <strong>
                {old ? text('DataRole.Replace') : ui('Button.Create')} ·{' '}
                {label(data.resources, r.dataInfoId)}
              </strong>
              {old && (
                <div>
                  {text('DataRole.Old')} · {describe(old)}
                </div>
              )}
              {data.rules.some(
                (x) =>
                  x.dataInfoId === r.dataInfoId &&
                  x.scopeType === 8 &&
                  x.isActived &&
                  batch.scopeType !== 8
              ) && <div>{text('DataRole.KeepAll')}</div>}
            </div>
          )
        })}
      </div>
    </Modal>
  )
}
