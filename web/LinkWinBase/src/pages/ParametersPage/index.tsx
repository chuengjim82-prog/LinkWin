import { useEffect, useState, useRef } from 'react'
import { PlusOutlined } from '@ant-design/icons'
import { Button, Empty, Form, Input, InputNumber, Modal, Select, Switch, message } from 'antd'
import DataList, { ListActions } from '@shared/components/DataList'
import ContinueAdding from '@shared/components/ContinueAdding'
import { usePageTitle } from '@/branding'
import { languageApi } from '@/api/language'
import {
  parameters,
  type ParameterQuery,
  type ParameterRow,
  type ParameterForm
} from '@/api/parameters'
import { desktopColumns } from './DesktopTable'
import MobileCards from './MobileCards'
import styles from './index.module.css'
import crud from '../Crud/Crud.module.css'

const initial: ParameterQuery = { page: 1, size: 20, keyword: '', appsId: null }
const required = [{ required: true, whitespace: true }]
export default function ParametersPage() {
  usePageTitle('系统参数')
  const [query, search] = useState(initial)
  const [keyword, setKeyword] = useState('')
  const [apps, setApps] = useState<{ value: number; label: string }[]>([])
  const [result, setResult] = useState<{
    query: ParameterQuery
    items: ParameterRow[]
    total: number
    error: string
  }>()
  const [editor, open] = useState<ParameterRow | null>()
  const [version, reset] = useState(0)
  const [keep, setKeep] = useState(false)
  const [saving, busy] = useState(false)
  const locked = useRef(false)
  const loading = result?.query !== query
  const builtin = !!editor?.isSysParam
  const appName = (id: number) => apps.find((a) => a.value === id)?.label ?? String(id)
  useEffect(() => {
    let active = true
    languageApi
      .catalog()
      .then((c) => {
        if (active) setApps(c.apps.map((a) => ({ label: a.id ? a.name : '公共', value: a.id })))
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [])
  useEffect(() => {
    let active = true
    parameters
      .list(query)
      .then(({ items, total }) => {
        if (!active) return
        const last = Math.max(1, Math.ceil(total / query.size))
        if (query.page > last) search({ ...query, page: last })
        else setResult({ query, items, total, error: '' })
      })
      .catch(() => {
        if (active) setResult({ query, items: [], total: 0, error: '参数加载失败' })
      })
    return () => {
      active = false
    }
  }, [query])
  function create() {
    setKeep(false)
    open(null)
  }
  async function write(data: ParameterForm | number) {
    if (locked.current) return
    locked.current = true
    busy(true)
    try {
      if (typeof data === 'number') await parameters.remove(data)
      else {
        await parameters.save(editor?.id, data)
        if (!editor && keep) reset((v) => v + 1)
        else open(undefined)
      }
      message.success(typeof data === 'number' ? '删除成功' : '保存成功')
      search((q) => ({ ...q }))
    } catch {
      /* 请求层提示错误，保留表单 */
    } finally {
      locked.current = false
      busy(false)
    }
  }
  return (
    <section className={styles.page} aria-label="系统参数">
      <DataList<ParameterRow>
        stickyHeader
        loading={loading}
        interactionBlocked={loading || saving}
        dataSource={result?.items ?? []}
        columns={desktopColumns(appName)}
        cardClassName={styles.card}
        cardContent={(row, actions) => (
          <MobileCards row={row} app={appName(row.appsId)} actions={actions} />
        )}
        error={result?.error}
        retry={() => search({ ...query })}
        empty={
          !query.keyword && query.appsId === null ? (
            <Empty description="暂无系统参数">
              <Button disabled={!apps.length} type="primary" onClick={create}>
                添加第一条系统参数
              </Button>
            </Empty>
          ) : undefined
        }
        filters={
          <form
            className={crud.searchBar}
            onSubmit={(e) => {
              e.preventDefault()
              search({ ...query, keyword: keyword.trim(), page: 1 })
            }}
          >
            <Select
              className={crud.filterSelect ?? ''}
              aria-label="筛选所属应用"
              allowClear
              placeholder="全部应用"
              value={query.appsId ?? undefined}
              options={apps}
              onChange={(value) =>
                search({ ...query, appsId: value ?? null, keyword: keyword.trim(), page: 1 })
              }
            />
            <Input
              aria-label="关键字"
              className={crud.keywordInput}
              placeholder="参数编码、名称、值或类型"
              value={keyword}
              allowClear
              onChange={(e) => setKeyword(e.target.value)}
            />
            <div className={crud.searchActions}>
              <Button type="primary" htmlType="submit" data-action="query" loading={loading}>
                查询
              </Button>
              <Button
                onClick={() => {
                  setKeyword('')
                  search({ ...initial, size: query.size })
                }}
              >
                重置
              </Button>
              <Button
                type="primary"
                icon={<PlusOutlined aria-hidden />}
                onClick={create}
                disabled={!apps.length}
              >
                新增
              </Button>
            </div>
          </form>
        }
        actions={(row, mobile) => (
          <ListActions
            labels={mobile}
            label="参数"
            edit={() => open(row)}
            deleteHint={row.isSysParam ? '内置参数不允许删除' : undefined}
            confirm={{ disabled: row.isSysParam, onConfirm: () => void write(row.id) }}
          />
        )}
        page={{
          current: query.page,
          size: query.size,
          total: result?.total ?? 0,
          onChange: (page, size) => search({ ...query, page, size })
        }}
      />
      {editor !== undefined && (
        <Modal
          open
          title={editor ? '编辑参数' : '新增参数'}
          onCancel={() => {
            if (!locked.current) open(undefined)
          }}
          confirmLoading={saving}
          okText="保存"
          okButtonProps={{ htmlType: 'submit', form: 'parameter-editor' }}
          footer={(buttons) =>
            editor ? (
              buttons
            ) : (
              <ContinueAdding checked={keep} onChange={setKeep} disabled={saving}>
                {buttons}
              </ContinueAdding>
            )
          }
        >
          <Form<ParameterForm>
            key={version}
            id="parameter-editor"
            layout="vertical"
            disabled={saving}
            initialValues={editor ?? { appsId: query.appsId ?? 0, isSysParam: false, sortIndex: 0 }}
            onFinish={(data) => void write(data)}
          >
            <Form.Item label="所属应用" name="appsId" rules={[{ required: true }]}>
              <Select disabled={builtin || saving} options={apps} />
            </Form.Item>
            <Form.Item label="参数编码" name="paramCode" rules={required}>
              <Input disabled={builtin || saving} maxLength={100} />
            </Form.Item>
            <Form.Item label="参数名称" name="paramName" rules={required}>
              <Input maxLength={250} />
            </Form.Item>
            <Form.Item label="参数值" name="paramValue">
              <Input maxLength={250} />
            </Form.Item>
            <Form.Item label="参数类型" name="paramType">
              <Input maxLength={50} />
            </Form.Item>
            <Form.Item label="排序" name="sortIndex" rules={[{ required: true }]}>
              <InputNumber precision={0} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item
              label="系统内置"
              name="isSysParam"
              valuePropName="checked"
              extra="设为内置后，不能删除、取消内置或更改所属应用和编码。"
            >
              <Switch disabled={builtin || saving} />
            </Form.Item>
            <Form.Item label="备注" name="remark">
              <Input.TextArea maxLength={255} />
            </Form.Item>
          </Form>
        </Modal>
      )}
    </section>
  )
}
