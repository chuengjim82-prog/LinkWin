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

const scopes = [
  '本人',
  '本部门',
  '本部门及下级',
  '本公司',
  '指定公司',
  '指定部门',
  '指定员工',
  '全部数据'
].map((label, index) => ({ value: index + 1, label }))
const label = (options: Option[], id: number) =>
  options.find((o) => o.value === id)?.label ?? '已失效 #' + id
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
const required = [{ required: true, message: '请选择' }]
const errorText = (error: unknown) => (error instanceof Error ? error.message : '操作失败')

export default function GrantDrawer({
  role,
  initialTab,
  onClose
}: {
  role: DataRoleDto
  initialTab: 'rules' | 'members'
  onClose: () => void
}) {
  const [data, setData] = useState<Grants>()
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)
  const [members, setMembers] = useState(initialTab === 'members')
  const [editing, setEditing] = useState<Row>()
  const [busy, setBusy] = useState(false)
  const [review, setReview] = useState<RuleBatch>()
  const [saveError, setSaveError] = useState('')
  const batch = !members && editing?.id === 0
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
      message.success('已保存 ' + count + ' 项资源规则')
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
      message.success(remove ? '已移除' : '已保存')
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
        return message.error('开始日期不能晚于结束日期')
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
      title={role.roleName + ' · 数据授权'}
      onClose={() => {
        if (!busy) onClose()
      }}
    >
      {!role.isActived && <Alert type="warning" message="角色已停用，授权暂不生效" />}
      {data?.readOnlyReason && <Alert type="info" title={data.readOnlyReason} />}
      {error ? (
        <Alert type="error" message={error} action={<Button onClick={refresh}>重试</Button>} />
      ) : !data ? (
        <Spin />
      ) : (
        <>
          <Tabs
            activeKey={members ? 'members' : 'rules'}
            items={[
              { key: 'rules', label: '数据范围 (' + data.rules.length + ')', disabled: busy },
              { key: 'members', label: '角色成员 (' + data.members.length + ')', disabled: busy }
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
              action={<Button onClick={refresh}>重新加载</Button>}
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
            {members ? '添加成员' : '批量设置范围'}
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
                <Form.Item name="authUserId" label="应用用户" rules={required}>
                  <Select
                    showSearch
                    optionFilterProp="label"
                    options={data.users}
                    placeholder="选择已关联该应用的用户"
                  />
                </Form.Item>
                <Space wrap>
                  {(['begDate', 'endDate'] as const).map((key) => (
                    <Form.Item
                      key={key}
                      name={key}
                      label={key === 'begDate' ? '开始日期' : '结束日期'}
                    >
                      <DatePicker placeholder="不限" />
                    </Form.Item>
                  ))}
                </Space>
              </>
            ) : (
              <>
                {batch ? (
                  <Form.Item
                    name="resourceIds"
                    label="数据资源"
                    rules={[
                      { type: 'array', required: true, min: 1, message: '请至少选择一个资源' }
                    ]}
                  >
                    <ResourceTree data={data} scope={scope} />
                  </Form.Item>
                ) : (
                  <Form.Item name="dataInfoId" label="数据资源" rules={required}>
                    <TreeSelect
                      showSearch
                      treeDefaultExpandAll
                      treeNodeFilterProp="title"
                      fieldNames={{ value: 'key' }}
                      treeData={resourceTree(data)}
                      placeholder="选择当前应用的数据资源"
                    />
                  </Form.Item>
                )}
                <Form.Item name="scopeType" label="范围" rules={required}>
                  <Select
                    options={scopes}
                    onChange={() => form.setFieldsValue({ ids: [], childrenIds: [] })}
                  />
                </Form.Item>
                {targets && (
                  <Form.Item name="ids" label="指定对象" rules={required}>
                    <Select mode="multiple" optionFilterProp="label" options={targets} />
                  </Form.Item>
                )}
                {scope === 6 && Boolean(ids?.length) && (
                  <Form.Item name="childrenIds" label="以下部门同时包含下级">
                    <Checkbox.Group
                      options={data.departments.filter((d) => ids?.includes(d.value))}
                    />
                  </Form.Item>
                )}
                <Form.Item name="remark" label="备注">
                  <Input maxLength={255} />
                </Form.Item>
                <Form.Item name="isActived" label="启用" valuePropName="checked">
                  <Switch />
                </Form.Item>
              </>
            )}
            <Space>
              <Button type="primary" htmlType="submit" loading={busy}>
                {batch ? '核对并保存' : '保存'}
              </Button>
              <Button onClick={() => setEditing(undefined)}>取消</Button>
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
            <Empty description={members ? '尚未分配成员' : '尚未配置范围'} />
          )}
          {rows.map((row) => (
            <div className={styles.row} key={row.id}>
              {'authUserId' in row ? (
                <div>
                  <strong>{label(data.users, row.authUserId)}</strong>
                  <div>
                    {row.begDate?.slice(0, 10) || '不限'} 至 {row.endDate?.slice(0, 10) || '不限'}
                  </div>
                </div>
              ) : (
                <div>
                  <strong>{label(data.resources, row.dataInfoId)}</strong> ·{' '}
                  {label(scopes, row.scopeType)} {!row.isActived && '（已停用）'}
                  <div>
                    {row.targets
                      .map(
                        (t) =>
                          label(optionsFor(data, row.scopeType) ?? [], t.targetDataId) +
                          (t.includeChildren ? '（含下级）' : '') +
                          (t.isActived === false ? '（已停用）' : '')
                      )
                      .join('、')}
                  </div>
                  {row.remark}
                </div>
              )}
              <Space>
                <Button disabled={busy || !!data.readOnlyReason} onClick={() => open(row)}>
                  编辑
                </Button>
                <Popconfirm
                  disabled={busy || !!data.readOnlyReason}
                  title="确定移除此授权？"
                  onConfirm={() => {
                    void commit(row, true)
                  }}
                >
                  <Button danger disabled={busy || !!data.readOnlyReason}>
                    移除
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
  const replaced = batch.resources.filter((r) => r.expectedRuleId > 0).length
  const targets = optionsFor(data, batch.scopeType) ?? []
  function describe(rule: Rule | RuleBatch) {
    return [
      rule.isActived ? '启用' : '停用',
      ...rule.targets.map(
        (t) =>
          label(targets, t.targetDataId) +
          (t.includeChildren ? '（含下级）' : '') +
          (t.isActived === false ? '（已停用）' : '')
      ),
      rule.remark
    ]
      .filter(Boolean)
      .join(' · ')
  }
  return (
    <Modal
      open
      title="确认数据范围"
      onCancel={onCancel}
      onOk={onSave}
      confirmLoading={busy}
      okText="确认保存"
      cancelText="返回编辑"
    >
      <p>
        <strong>{label(scopes, batch.scopeType)}</strong> · {describe(batch)}
      </p>
      <Alert
        type={replaced ? 'warning' : 'info'}
        message={'新增 ' + (batch.resources.length - replaced) + ' 项，替换 ' + replaced + ' 项'}
        description="只替换相同类型的规则及其明细。其他范围继续生效，最终可见数据取各项授权的并集。"
      />
      <div className={styles.review}>
        {batch.resources.map((r) => {
          const old = data.rules.find((x) => x.id === r.expectedRuleId)
          return (
            <div key={r.dataInfoId}>
              <strong>
                {old ? '替换' : '新增'} · {label(data.resources, r.dataInfoId)}
              </strong>
              {old && <div>原设置 · {describe(old)}</div>}
              {data.rules.some(
                (x) =>
                  x.dataInfoId === r.dataInfoId &&
                  x.scopeType === 8 &&
                  x.isActived &&
                  batch.scopeType !== 8
              ) && <div>保留已启用的全部数据权限</div>}
            </div>
          )
        })}
      </div>
    </Modal>
  )
}
