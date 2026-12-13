import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  Button,
  Empty,
  Form,
  Input,
  InputNumber,
  Modal,
  Pagination,
  Popconfirm,
  Select,
  Spin,
  Switch,
  Table,
  Tooltip,
  message
} from 'antd'
import {
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined
} from '@ant-design/icons'
import { servKindApi, servTypeApi } from '@/api/entities'
import DataListLayout from '@/components/DataListLayout'
import useMediaQuery from '@/components/useMediaQuery'
import { FormValueError } from '@/resources/formValues'
import {
  servKindToCreate,
  servKindToForm,
  servKindToUpdate,
  servTypeToCreate,
  servTypeToForm,
  servTypeToUpdate,
  type ServKindForm,
  type ServTypeForm
} from '@/resources/forms/bzss'
import type { ServKindDto, ServTypeDto } from '@/types/bzss'
import common from '@/pages/Crud/Crud.module.css'
import styles from './ServicesPage.module.css'

type Query = { keyword: string; page: number; size: number }
const initialQuery: Query = { keyword: '', page: 1, size: 20 }
const boolColumns = new Set(['isSale', 'isBuy', 'isActived'])

async function loadKinds() {
  const kinds: ServKindDto[] = []
  for (let page = 1; ; page++) {
    const data = await servKindApi.page({ page, size: 200 })
    kinds.push(...data.items)
    if (kinds.length >= data.total) {
      if (
        kinds.length !== data.total ||
        new Set(kinds.map((kind) => kind.id)).size !== kinds.length
      ) {
        throw new Error('业务类别已发生变化，请重新加载')
      }
      return kinds
    }
    if (!data.items.length) throw new Error('业务类别列表不完整')
  }
}

function filterKinds(kinds: ServKindDto[], keyword: string) {
  if (!keyword) return kinds
  const text = keyword.toLowerCase()
  return kinds.filter((kind) =>
    [
      kind.nameCn,
      kind.nameEn,
      kind.code,
      kind.remark,
      kind.creatorNic,
      kind.updaterNic,
      kind.deleterNic
    ].some((value) => value?.toLowerCase().includes(text))
  )
}

function Controls({
  title,
  name,
  disabled,
  draft,
  setDraft,
  search,
  create
}: {
  title: string
  name?: string | undefined
  disabled: boolean
  draft: string
  setDraft: (value: string) => void
  search: (keyword: string) => void
  create: () => void
}) {
  return (
    <>
      <div className={styles.heading}>
        <h2>{title}</h2>
        {name && <span title={name}>{name}</span>}
      </div>
      <form
        className={styles.search}
        onSubmit={(event) => {
          event.preventDefault()
          if (!disabled) search(draft.trim())
        }}
      >
        <Button
          type="primary"
          htmlType="button"
          disabled={disabled}
          icon={<PlusOutlined />}
          onClick={create}
          aria-label={`新增${title}`}
        >
          新增
        </Button>
        <Input
          allowClear
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="请输入关键字"
          aria-label={`${title}关键字`}
          disabled={disabled}
        />
        <div>
          <Button
            disabled={disabled}
            aria-label={`重置${title}`}
            title="重置"
            icon={<ReloadOutlined />}
            onClick={() => {
              setDraft('')
              search('')
            }}
          />
          <Button
            type="primary"
            htmlType="submit"
            disabled={disabled}
            aria-label={`查询${title}`}
            title="查询"
            icon={<SearchOutlined />}
          />
        </div>
      </form>
    </>
  )
}

function Actions({
  title,
  row,
  name,
  edit,
  removed
}: {
  title: string
  row: { id: number }
  name: string
  edit: () => void
  removed: () => void
}) {
  async function remove() {
    try {
      if (title === '业务类别') await servKindApi.remove(row.id)
      else await servTypeApi.remove(row.id)
      message.success('删除成功')
      removed()
    } catch {
      // 请求拦截器已经提示失败原因。
    }
  }

  return (
    <div className={styles.actions}>
      <Tooltip title="编辑">
        <Button
          type="text"
          size="small"
          className={common.editButton ?? ''}
          icon={<EditOutlined />}
          aria-label="编辑"
          onClick={edit}
        />
      </Tooltip>
      <Popconfirm
        title={`确认删除${title}「${name}」？`}
        onConfirm={() => {
          void remove()
        }}
      >
        <Button
          type="text"
          size="small"
          danger
          className={common.deleteButton ?? ''}
          icon={<DeleteOutlined />}
          title="删除"
          aria-label="删除"
        />
      </Popconfirm>
    </div>
  )
}

function Pager({
  query,
  total,
  change,
  compact
}: {
  query: Query
  total: number
  change: (query: Query) => void
  compact: boolean
}) {
  const narrow = useMediaQuery('(max-width: 767px)')
  if (total === 0) return null
  return (
    <Pagination
      size="small"
      current={query.page}
      pageSize={query.size}
      total={total}
      simple={narrow ? { readOnly: true } : compact}
      showSizeChanger={!compact}
      showQuickJumper={!compact}
      showTotal={(count) => `共 ${count} 条`}
      onChange={(page, size) => change({ ...query, page: size === query.size ? page : 1, size })}
    />
  )
}

function Overlay({
  loading,
  error,
  retry
}: {
  loading: boolean
  error: string
  retry: () => void
}) {
  if (loading)
    return (
      <div className={common.loadingMask} role="status">
        <Spin />
        正在加载
      </div>
    )
  if (!error) return null
  return (
    <div className={common.failureMask} role="alert">
      <span>{error}</span>
      <Button size="small" onClick={retry}>
        重新加载
      </Button>
    </div>
  )
}

function EditDialog<F extends object>({
  title,
  editing,
  initial,
  onCancel,
  onSave,
  children
}: {
  title: string
  editing: { id: number } | null | undefined
  initial: F
  onCancel: () => void
  onSave: (values: F) => Promise<number | void>
  children: ReactNode
}) {
  const [saving, setSaving] = useState(false)
  const formId = `${title}-edit-form`
  return (
    <Modal
      title={editing ? `编辑${title}` : `新增${title}`}
      open={editing !== undefined}
      width={560}
      centered
      className={common.editDialog ?? ''}
      classNames={{ container: common.dialogContainer ?? '', body: common.dialogBody ?? '' }}
      confirmLoading={saving}
      okButtonProps={{ htmlType: 'submit', form: formId }}
      cancelButtonProps={{ disabled: saving }}
      closable={!saving}
      mask={{ closable: !saving }}
      keyboard={!saving}
      onCancel={() => {
        if (!saving) onCancel()
      }}
      destroyOnHidden
    >
      <Form<F>
        id={formId}
        key={editing ? String(editing.id) : 'create'}
        initialValues={initial}
        layout="horizontal"
        colon={false}
        labelAlign="left"
        labelCol={{ flex: '96px' }}
        wrapperCol={{ flex: 'auto' }}
        size="small"
        className={common.editForm}
        requiredMark={(label, { required }) =>
          required ? (
            <>
              {label}
              <span className={common.requiredMark} aria-hidden="true">
                *
              </span>
            </>
          ) : (
            label
          )
        }
        onFinish={(values) => {
          if (saving) return
          setSaving(true)
          onSave(values)
            .catch((error: unknown) => {
              if (error instanceof FormValueError) message.error(error.message)
            })
            .finally(() => setSaving(false))
        }}
      >
        {children}
      </Form>
    </Modal>
  )
}

export default function ServicesPage() {
  const [kinds, setKinds] = useState<ServKindDto[]>([])
  const [query, setQuery] = useState(initialQuery)
  const [draft, setDraft] = useState('')
  const [selectedId, setSelectedId] = useState<number>()
  const [editing, setEditing] = useState<ServKindDto | null>()
  const [reload, setReload] = useState<{ target?: number }>({})
  const [loaded, setLoaded] = useState<{ token: object; failed: boolean }>()
  const viewport = useRef<HTMLDivElement>(null)
  const queryRef = useRef(initialQuery)
  const selectedIdRef = useRef<number | undefined>(undefined)
  const loading = loaded?.token !== reload
  const error = loaded?.token === reload && loaded.failed ? '数据加载失败，请重试' : ''
  const filtered = filterKinds(kinds, query.keyword)
  const visible = filtered.slice((query.page - 1) * query.size, query.page * query.size)
  const selected = visible.find((kind) => kind.id === selectedId) ?? visible[0]

  function changePage(next: Query, rows = kinds, target?: number) {
    let matches = filterKinds(rows, next.keyword)
    if (target !== undefined) {
      if (!matches.some((kind) => kind.id === target)) {
        matches = rows
        next = { ...next, keyword: '' }
        setDraft('')
      }
      const index = matches.findIndex((kind) => kind.id === target)
      if (index >= 0) next = { ...next, page: Math.floor(index / next.size) + 1 }
      else message.warning('目标类别已不可用，请刷新后重试')
    }
    const page = Math.min(next.page, Math.max(1, Math.ceil(matches.length / next.size)))
    const current = matches.slice((page - 1) * next.size, page * next.size)
    const preferred = target ?? selectedIdRef.current
    const pageQuery = { ...next, page }
    const nextId = current.find((kind) => kind.id === preferred)?.id ?? current[0]?.id
    queryRef.current = pageQuery
    selectedIdRef.current = nextId
    setQuery(pageQuery)
    setSelectedId(nextId)
  }

  useEffect(() => {
    let cancelled = false
    const token = reload
    const target = reload.target
    loadKinds()
      .then((rows) => {
        if (cancelled) return
        setKinds(rows)
        let next = queryRef.current
        let matches = filterKinds(rows, next.keyword)
        if (target !== undefined) {
          if (!matches.some((kind) => kind.id === target)) {
            matches = rows
            next = { ...next, keyword: '' }
            setDraft('')
          }
          const index = matches.findIndex((kind) => kind.id === target)
          if (index >= 0) next = { ...next, page: Math.floor(index / next.size) + 1 }
          else message.warning('目标类别已不可用，请刷新后重试')
        }
        const page = Math.min(next.page, Math.max(1, Math.ceil(matches.length / next.size)))
        const visibleRows = matches.slice((page - 1) * next.size, page * next.size)
        const preferred = target ?? selectedIdRef.current
        const pageQuery = { ...next, page }
        const nextId = visibleRows.find((kind) => kind.id === preferred)?.id ?? visibleRows[0]?.id
        queryRef.current = pageQuery
        selectedIdRef.current = nextId
        setQuery(pageQuery)
        setSelectedId(nextId)
        setLoaded({ token, failed: false })
      })
      .catch(() => {
        if (!cancelled) setLoaded({ token, failed: true })
      })
    return () => {
      cancelled = true
    }
  }, [reload])

  useEffect(() => {
    viewport.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [selected?.id, query, loading])

  const blocked = loading || !!error
  return (
    <section className={styles.page} aria-label="产品服务">
      <section className={styles.types} aria-label="业务类别">
        <DataListLayout
          loading={loading}
          interactionBlocked={blocked}
          tableViewportRef={viewport}
          filters={
            <Controls
              title="业务类别"
              disabled={blocked}
              draft={draft}
              setDraft={setDraft}
              search={(keyword) => changePage({ ...query, keyword, page: 1 })}
              create={() => setEditing(null)}
            />
          }
          table={
            visible.length
              ? visible.map((kind) => (
                  <div
                    key={kind.id}
                    className={styles.typeRow}
                    data-selected={selected?.id === kind.id}
                  >
                    <button
                      type="button"
                      className={styles.typeButton}
                      aria-pressed={selected?.id === kind.id}
                      onClick={() => {
                        selectedIdRef.current = kind.id
                        setSelectedId(kind.id)
                      }}
                      title={`${kind.nameCn}（${kind.code}）`}
                    >
                      <strong>{kind.nameCn}</strong>
                      <span>{kind.code}</span>
                    </button>
                    <Actions
                      title="业务类别"
                      row={kind}
                      name={kind.nameCn}
                      edit={() => setEditing(kind)}
                      removed={() => setReload({})}
                    />
                  </div>
                ))
              : !blocked && (
                  <Empty
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    description={query.keyword ? '未找到匹配的类别' : '暂无业务类别'}
                  />
                )
          }
          pagination={<Pager query={query} total={filtered.length} change={changePage} compact />}
          loadingOverlay={
            <Overlay loading={loading} error={error} retry={() => setReload({ ...reload })} />
          }
        />
        {editing !== undefined && (
          <EditDialog<ServKindForm>
            title="业务类别"
            editing={editing}
            initial={servKindToForm(editing ?? undefined)}
            onCancel={() => setEditing(undefined)}
            onSave={async (values) => {
              const id = editing ? editing.id : await servKindApi.create(servKindToCreate(values))
              if (editing) await servKindApi.update(editing.id, servKindToUpdate(values))
              message.success('保存成功')
              const target = editing ? selected?.id : id
              setReload(target === undefined ? {} : { target })
              setEditing(undefined)
            }}
          >
            <Form.Item name="code" label="编码" rules={[{ required: true, message: '请填写编码' }]}>
              <Input />
            </Form.Item>
            <Form.Item
              name="nameEn"
              label="英文名"
              rules={[{ required: true, message: '请填写英文名' }]}
            >
              <Input />
            </Form.Item>
            <Form.Item
              name="nameCn"
              label="中文名"
              rules={[{ required: true, message: '请填写中文名' }]}
            >
              <Input />
            </Form.Item>
            <Form.Item
              name="sortIndex"
              label="排序"
              rules={[{ required: true, message: '请填写排序' }]}
            >
              <InputNumber style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="isActived" label="启用" valuePropName="checked">
              <Switch />
            </Form.Item>
            <Form.Item name="remark" label="备注">
              <Input.TextArea rows={3} />
            </Form.Item>
          </EditDialog>
        )}
      </section>
      <TypePanel
        key={selected?.id}
        kind={selected}
        kinds={kinds}
        blocked={blocked}
        locate={(target) => changePage(query, kinds, target)}
      />
    </section>
  )
}

function TypePanel({
  kind,
  kinds,
  blocked,
  locate
}: {
  kind: ServKindDto | undefined
  kinds: ServKindDto[]
  blocked: boolean
  locate: (id: number) => void
}) {
  const compact = useMediaQuery('(max-width: 1280px)')
  const narrow = useMediaQuery('(max-width: 900px)')
  const kindId = kind?.id
  const [query, setQuery] = useState(initialQuery)
  const [draft, setDraft] = useState('')
  const [editing, setEditing] = useState<ServTypeDto | null>()
  const request = useMemo(
    () => ({ kindId, page: query.page, size: query.size, keyword: query.keyword }),
    [kindId, query.page, query.size, query.keyword]
  )
  const [loaded, setLoaded] = useState<{
    request: typeof request
    failed: boolean
    data: { items: ServTypeDto[]; total: number }
  }>()
  const loading = kindId !== undefined && loaded?.request !== request
  const error = loaded?.request === request && loaded.failed ? '数据加载失败，请重试' : ''
  const data = loaded?.request === request && !loaded.failed ? loaded.data : { items: [], total: 0 }
  const viewport = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (request.kindId === undefined) return
    const kindId = request.kindId
    let cancelled = false
    const current = request
    servTypeApi
      .page({
        kindId,
        page: current.page,
        size: current.size,
        ...(current.keyword ? { keyword: current.keyword } : {})
      })
      .then((page) => {
        if (cancelled) return
        if (page.items.some((item) => item.kindId !== current.kindId))
          throw new Error('服务类型所属类别不匹配')
        const last = Math.max(1, Math.ceil(page.total / current.size))
        if (current.page > last) {
          setQuery((value) => ({ ...value, page: last }))
          return
        }
        setLoaded({ request: current, failed: false, data: page })
        viewport.current?.scrollTo(0, 0)
      })
      .catch(() => {
        if (!cancelled) setLoaded({ request: current, failed: true, data: { items: [], total: 0 } })
      })
    return () => {
      cancelled = true
    }
  }, [request])

  const columns = [
    { dataIndex: 'code', title: '编码' },
    { dataIndex: 'nameEn', title: '英文名' },
    { dataIndex: 'nameCn', title: '中文名' },
    { dataIndex: 'sortIndex', title: '排序' },
    { dataIndex: 'isSale', title: '销售' },
    { dataIndex: 'isBuy', title: '采购' },
    { dataIndex: 'isActived', title: '启用' },
    { dataIndex: 'remark', title: '备注' }
  ]
  const fields = narrow
    ? columns.toSorted(
        (a, b) => Number(b.dataIndex === 'nameCn') - Number(a.dataIndex === 'nameCn')
      )
    : columns
  const tableColumns = [
    ...fields.map((column) => ({
      ...column,
      ellipsis: true,
      width: boolColumns.has(column.dataIndex) || column.dataIndex === 'sortIndex' ? 72 : 144,
      render: (value: unknown) =>
        boolColumns.has(column.dataIndex)
          ? value
            ? '是'
            : '否'
          : typeof value === 'string' || typeof value === 'number'
            ? value
            : ''
    })),
    {
      title: '操作',
      key: 'actions',
      width: 88,
      align: 'center' as const,
      ...(narrow ? {} : { fixed: 'right' as const, className: common.actionColumn ?? '' }),
      render: (_: unknown, row: ServTypeDto) => (
        <Actions
          title="服务类型"
          row={row}
          name={row.nameCn}
          edit={() => setEditing(row)}
          removed={() => setQuery((current) => ({ ...current }))}
        />
      )
    }
  ]
  const createValues = servTypeToForm()
  const initial = editing ? servTypeToForm(editing) : { ...createValues, kindId: kindId ?? null }

  return (
    <section className={styles.items} aria-label="服务类型">
      <DataListLayout
        loading={loading}
        interactionBlocked={blocked || loading || !!error}
        tableViewportRef={viewport}
        filters={
          <Controls
            title="服务类型"
            name={kind?.nameCn}
            disabled={!kind || blocked || loading}
            draft={draft}
            setDraft={setDraft}
            search={(keyword) => setQuery({ ...query, keyword, page: 1 })}
            create={() => setEditing(null)}
          />
        }
        table={
          kind ? (
            <Table<ServTypeDto>
              className={common.resultTable ?? ''}
              rowKey="id"
              tableLayout="fixed"
              size="middle"
              columns={tableColumns}
              dataSource={data.items}
              pagination={false}
              scroll={{ x: 900 }}
              locale={{
                emptyText: (
                  <Empty
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    description={query.keyword ? '未找到匹配的服务类型' : '该类别暂无服务类型'}
                  />
                )
              }}
            />
          ) : (
            !blocked && (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="请先选择业务类别" />
            )
          )
        }
        pagination={<Pager query={query} total={data.total} change={setQuery} compact={compact} />}
        loadingOverlay={
          <Overlay loading={loading} error={error} retry={() => setQuery({ ...query })} />
        }
      />
      {editing !== undefined && (
        <EditDialog<ServTypeForm>
          title="服务类型"
          editing={editing}
          initial={initial}
          onCancel={() => setEditing(undefined)}
          onSave={async (values) => {
            if (editing) await servTypeApi.update(editing.id, servTypeToUpdate(values))
            else await servTypeApi.create(servTypeToCreate(values))
            message.success('保存成功')
            const nextKind = typeof values.kindId === 'number' ? values.kindId : kindId
            setEditing(undefined)
            if (nextKind !== undefined && nextKind !== kindId) locate(nextKind)
            else if (editing) setQuery({ ...query })
            else {
              setDraft('')
              setQuery({ ...query, keyword: '', page: 1 })
            }
          }}
        >
          <Form.Item
            name="kindId"
            label="业务类别"
            rules={[{ required: true, message: '请选择业务类别' }]}
          >
            <Select
              options={kinds.map((row) => ({
                value: row.id,
                label: `${row.nameCn}（${row.code}）`
              }))}
              showSearch={{ optionFilterProp: 'label' }}
              placeholder="搜索业务类别名称或编码"
              notFoundContent="未找到匹配的业务类别"
            />
          </Form.Item>
          <Form.Item name="code" label="编码" rules={[{ required: true, message: '请填写编码' }]}>
            <Input />
          </Form.Item>
          <Form.Item
            name="nameEn"
            label="英文名"
            rules={[{ required: true, message: '请填写英文名' }]}
          >
            <Input />
          </Form.Item>
          <Form.Item
            name="nameCn"
            label="中文名"
            rules={[{ required: true, message: '请填写中文名' }]}
          >
            <Input />
          </Form.Item>
          <Form.Item
            name="sortIndex"
            label="排序"
            rules={[{ required: true, message: '请填写排序' }]}
          >
            <InputNumber style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="isSale" label="销售" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item name="isBuy" label="采购" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item name="isActived" label="启用" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item name="remark" label="备注">
            <Input.TextArea rows={3} />
          </Form.Item>
        </EditDialog>
      )}
    </section>
  )
}
