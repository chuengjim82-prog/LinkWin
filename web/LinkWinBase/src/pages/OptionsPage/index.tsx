import { useState, useEffect } from 'react'
import { Button, Empty, Form, Input, InputNumber, Modal, Select, message } from 'antd'
import DataList from '@shared/components/DataList'
import useMediaQuery from '@shared/components/useMediaQuery'
import MultiLangInput from '@shared/components/MultiLangInput'
import MultiLangText from '@shared/components/MultiLangText'
import ContinueAdding from '@shared/components/ContinueAdding'
import {
  loadRows,
  saveOption,
  deleteOption,
  initial,
  type Kind,
  type Item,
  type Query,
  type Row
} from '@/api/options'
export type { Row } from '@/api/options'
import { languageApi } from '@/api/language'
import { usePageTitle } from '@/branding'
import { desktopColumns } from './DesktopTable'
import MobileCards from './MobileCards'
import styles from './index.module.css'

type Editor = { kind: boolean; row?: Row }
function useRows(kindId: number, query: Query, change?: (q: Query) => void) {
  const [revision, refresh] = useState(0)
  const [state, set] = useState<{
    rows: Row[]
    total: number
    key: number
    revision: number
    query: Query
    error: string
  }>({ rows: [], total: 0, key: 0, revision: -1, query, error: '' })
  useEffect(() => {
    if (change && !kindId) return
    let active = true
    loadRows(kindId, query)
      .then(({ items, total }) => {
        if (!active) return
        const last = Math.max(1, Math.ceil(total / query.size))
        if (change && query.page > last) {
          change({ ...query, page: last })
          return
        }
        set({ rows: items, total, key: kindId, revision, query, error: '' })
      })
      .catch(() => {
        if (active) set({ rows: [], total: 0, key: kindId, revision, query, error: '加载失败' })
      })
    return () => {
      active = false
    }
  }, [kindId, query, change, revision])
  return {
    ...state,
    loading: state.key !== kindId || state.revision !== revision || state.query !== query,
    rows: state.key === kindId ? state.rows : [],
    retry: () => refresh((r) => r + 1)
  }
}

export default function OptionsPage() {
  usePageTitle('选项管理')
  const mobile = useMediaQuery('(max-width: 767px)')
  const [detail, setDetail] = useState(false)
  const [apps, setApps] = useState<{ value: number; label: string }[]>([])
  const [appsId, filter] = useState<number>()
  const [selected, select] = useState(0)
  const [left, setLeft] = useState(initial)
  const [right, setRight] = useState(initial)
  const [editor, open] = useState<Editor>()
  const [saving, busy] = useState(false)
  const [keep, continueAdding] = useState(false)
  const [version, reset] = useState(0)
  const kinds = useRows(0, initial)
  const appName = (id: number) => apps.find((a) => a.value === id)?.label ?? String(id)
  useEffect(() => {
    let active = true
    languageApi
      .catalog()
      .then((c) => {
        if (active) setApps(c.apps.map((a) => ({ value: a.id, label: a.id ? a.name : '公共' })))
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [])
  const filtered = kinds.rows.filter(
    (r) =>
      'appsId' in r &&
      (appsId === undefined || appsId === r.appsId) &&
      [r.kindCode, r.remark, ...Object.values(r.names)].some((v) =>
        v?.toLowerCase().includes(left.keyword.toLowerCase())
      )
  )
  const first =
    Math.min(left.page - 1, Math.max(0, Math.ceil(filtered.length / left.size) - 1)) * left.size
  const current =
    filtered.slice(first, first + left.size).find((r) => r.id === selected) ?? filtered[first]
  const id = current?.id ?? 0
  const items = useRows(id, right, setRight)
  function choose(value: number) {
    select(value)
    setRight(initial)
    setDetail(true)
  }
  function edit(kind: boolean, row?: Row) {
    continueAdding(false)
    open(row ? { kind, row } : { kind })
  }
  async function save(data: Kind | Item) {
    if (!editor || saving) return
    busy(true)
    try {
      const row = editor.row
      await saveOption(row?.id, data)
      message.success('保存成功')
      if (editor.kind) kinds.retry()
      else items.retry()
      if (!row && keep) reset((n) => n + 1)
      else open(undefined)
    } catch {
      /* 请求层显示错误，保留表单 */
    } finally {
      busy(false)
    }
  }
  function list(kind: boolean) {
    const source = kind ? kinds : items
    const rows = kind ? filtered : items.rows
    const q = kind ? left : right
    const update = kind ? setLeft : setRight
    const total = kind ? rows.length : source.total
    const page = Math.min(q.page, Math.max(1, Math.ceil(total / q.size)))
    return (
      <DataList<Row>
        key={kind ? 'kind' : id}
        stickyHeader
        columns={desktopColumns(kind, appName)}
        searchLabel={kind ? '选项类别' : '选项项目'}
        dataSource={kind ? rows.slice((page - 1) * q.size, page * q.size) : rows}
        {...(kind ? { selectedId: id, onSelect: (value: number) => choose(value) } : {})}
        loading={source.loading}
        error={source.error}
        retry={source.retry}
        onSearch={(keyword) => {
          update({ ...q, page: 1, keyword })
          if (kind) {
            select(0)
            setRight(initial)
            kinds.retry()
          }
        }}
        onCreate={() => edit(kind)}
        onEdit={(row) => edit(kind, row)}
        onDelete={async (row) => {
          await deleteOption(kind, row.id)
          source.retry()
        }}
        cardClassName={styles.card}
        cardContent={(row, actions) => (
          <MobileCards row={row} actions={actions} appName={appName} />
        )}
        page={{
          current: page,
          size: q.size,
          total,
          onChange: (page, size) => {
            update({ ...q, page, size })
            if (kind) {
              select(0)
              setRight(initial)
            }
          }
        }}
      />
    )
  }
  const showItems = !!current && (!mobile || detail)
  return (
    <div className={styles.page}>
      <>
        <section hidden={mobile && showItems} className={styles.panel} aria-label="选项类别">
          <div className={styles.header}>
            <strong>选项类别</strong>
            <Select
              aria-label="筛选所属应用"
              style={{ width: 150 }}
              allowClear
              placeholder="全部应用"
              options={apps}
              value={appsId}
              onChange={(value) => {
                filter(value)
                select(0)
                setRight(initial)
                setLeft({ ...left, page: 1 })
              }}
            />
          </div>
          {list(true)}
        </section>
      </>
      {showItems ? (
        <section className={styles.panel} aria-label="选项项目">
          <div className={styles.header}>
            {mobile && <Button onClick={() => setDetail(false)}>返回类别</Button>}
            <strong>
              <MultiLangText value={current.names} empty={current.displayName} /> · 选项项目
            </strong>
          </div>
          {list(false)}
        </section>
      ) : (
        !mobile && (
          <section className={styles.panel}>
            <Empty description="请选择选项类别" />
          </section>
        )
      )}
      {editor && (
        <Modal
          open
          destroyOnHidden
          title={(editor.row ? '编辑' : '新增') + (editor.kind ? '选项类别' : '选项项目')}
          onCancel={() => {
            if (!saving) open(undefined)
          }}
          okButtonProps={{ htmlType: 'submit', form: 'option-editor' }}
          confirmLoading={saving}
          okText="保存"
          footer={(buttons) =>
            editor.row ? (
              buttons
            ) : (
              <ContinueAdding checked={keep} onChange={continueAdding} disabled={saving}>
                {buttons}
              </ContinueAdding>
            )
          }
        >
          <Form<Kind | Item>
            key={version}
            id="option-editor"
            layout="vertical"
            preserve={false}
            initialValues={editor.row ?? { sortIndex: 0, appsId: appsId ?? 0, kindId: id }}
            onFinish={(data) => void save(data)}
            disabled={saving}
          >
            {editor.kind ? (
              <Form.Item label="所属应用" name="appsId" rules={[{ required: true }]}>
                <Select options={apps} />
              </Form.Item>
            ) : (
              <Form.Item label="所属类别" name="kindId" rules={[{ required: true }]}>
                <Select
                  showSearch={{ optionFilterProp: 'label' }}
                  options={kinds.rows.map((r) => ({
                    value: r.id,
                    label:
                      'kindCode' in r
                        ? appName(r.appsId) +
                          ' · ' +
                          (r.names.zh || r.displayName) +
                          ' (' +
                          r.kindCode +
                          ')'
                        : ''
                  }))}
                />
              </Form.Item>
            )}
            <Form.Item
              label={editor.kind ? '类别编码' : '项编码'}
              name={editor.kind ? 'kindCode' : 'itemCode'}
              rules={[{ required: true, whitespace: true }]}
            >
              <Input maxLength={100} />
            </Form.Item>
            <MultiLangInput name="names" label={editor.kind ? '类别名称' : '项目名称'} />
            <Form.Item label="排序" name="sortIndex" rules={[{ required: true }]}>
              <InputNumber precision={0} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item label="备注" name="remark">
              <Input.TextArea maxLength={255} />
            </Form.Item>
          </Form>
        </Modal>
      )}
    </div>
  )
}
