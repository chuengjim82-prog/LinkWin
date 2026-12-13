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
import { feeItemApi, servCostApi, servTypeViewApi } from '@/api/entities'
import DataListLayout from '@/components/DataListLayout'
import useMediaQuery from '@/components/useMediaQuery'
import { FormValueError } from '@/resources/formValues'
import {
  servCostToCreate,
  servCostToForm,
  servCostToUpdate,
  type ServCostForm
} from '@/resources/forms/bzss'
import type { FeeItemDto, ServCostDto, ServTypeViewDto } from '@/types/bzss'
import common from '@/pages/Crud/Crud.module.css'
import styles from './ServicesPage.module.css'

type Query = { keyword: string; page: number; size: number }
const initialQuery: Query = { keyword: '', page: 1, size: 20 }
const boolColumns = new Set(['isNecessary'])

async function loadTypes() {
  const types: ServTypeViewDto[] = []
  for (let page = 1; ; page++) {
    const data = await servTypeViewApi.page({ page, size: 200 })
    types.push(...data.items)
    if (types.length >= data.total) {
      if (
        types.length !== data.total ||
        new Set(types.map((type) => type.id)).size !== types.length
      ) {
        throw new Error('服务类型已发生变化，请重新加载')
      }
      return types
    }
    if (!data.items.length) throw new Error('服务类型列表不完整')
  }
}

function filterTypes(types: ServTypeViewDto[], keyword: string) {
  if (!keyword) return types
  const text = keyword.toLowerCase()
  return types.filter((type) =>
    [
      type.nameCn,
      type.nameEn,
      type.code,
      type.servKindNameCn,
      type.servKindNameEn,
      type.servKindCode,
      type.remark,
      type.creatorNic,
      type.updaterNic,
      type.deleterNic
    ].some((value) => value?.toLowerCase().includes(text))
  )
}

function typeLabel(type: ServTypeViewDto) {
  return `${type.servKindNameCn} / ${type.nameCn}（${type.code}）`
}

async function loadFeeItems() {
  const items: FeeItemDto[] = []
  for (let page = 1; ; page++) {
    const data = await feeItemApi.page({ page, size: 200 })
    items.push(...data.items)
    if (items.length >= data.total) {
      if (items.length !== data.total || new Set(items.map((item) => item.id)).size !== items.length) {
        throw new Error('费用项目已发生变化，请重新打开')
      }
      return items
    }
    if (!data.items.length) throw new Error('费用项目列表不完整')
  }
}

function feeLabel(item: FeeItemDto) {
  return item.nameEn ? `${item.nameCn}（${item.nameEn}）` : item.nameCn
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
  create?: () => void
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
        {create && (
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
        )}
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
  row,
  name,
  edit,
  removed
}: {
  row: { id: number }
  name: string
  edit: () => void
  removed: () => void
}) {
  async function remove() {
    try {
      await servCostApi.remove(row.id)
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
        title={`确认删除费用「${name}」？`}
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

export default function CostPage() {
  const [types, setTypes] = useState<ServTypeViewDto[]>([])
  const [query, setQuery] = useState(initialQuery)
  const [draft, setDraft] = useState('')
  const [selectedId, setSelectedId] = useState<number>()
  const [reload, setReload] = useState<{ target?: number }>({})
  const [loaded, setLoaded] = useState<{ token: object; failed: boolean }>()
  const viewport = useRef<HTMLDivElement>(null)
  const queryRef = useRef(initialQuery)
  const selectedIdRef = useRef<number | undefined>(undefined)
  const loading = loaded?.token !== reload
  const error = loaded?.token === reload && loaded.failed ? '数据加载失败，请重试' : ''
  const filtered = filterTypes(types, query.keyword)
  const visible = filtered.slice((query.page - 1) * query.size, query.page * query.size)
  const selected = visible.find((type) => type.id === selectedId) ?? visible[0]

  function changePage(next: Query, rows = types, target?: number) {
    let matches = filterTypes(rows, next.keyword)
    if (target !== undefined) {
      if (!matches.some((type) => type.id === target)) {
        matches = rows
        next = { ...next, keyword: '' }
        setDraft('')
      }
      const index = matches.findIndex((type) => type.id === target)
      if (index >= 0) next = { ...next, page: Math.floor(index / next.size) + 1 }
      else message.warning('目标服务类型已不可用，请刷新后重试')
    }
    const page = Math.min(next.page, Math.max(1, Math.ceil(matches.length / next.size)))
    const current = matches.slice((page - 1) * next.size, page * next.size)
    const preferred = target ?? selectedIdRef.current
    const pageQuery = { ...next, page }
    const nextId = current.find((type) => type.id === preferred)?.id ?? current[0]?.id
    queryRef.current = pageQuery
    selectedIdRef.current = nextId
    setQuery(pageQuery)
    setSelectedId(nextId)
  }

  useEffect(() => {
    let cancelled = false
    const token = reload
    const target = reload.target
    loadTypes()
      .then((rows) => {
        if (cancelled) return
        setTypes(rows)
        let next = queryRef.current
        let matches = filterTypes(rows, next.keyword)
        if (target !== undefined) {
          if (!matches.some((type) => type.id === target)) {
            matches = rows
            next = { ...next, keyword: '' }
            setDraft('')
          }
          const index = matches.findIndex((type) => type.id === target)
          if (index >= 0) next = { ...next, page: Math.floor(index / next.size) + 1 }
          else message.warning('目标服务类型已不可用，请刷新后重试')
        }
        const page = Math.min(next.page, Math.max(1, Math.ceil(matches.length / next.size)))
        const visibleRows = matches.slice((page - 1) * next.size, page * next.size)
        const preferred = target ?? selectedIdRef.current
        const pageQuery = { ...next, page }
        const nextId = visibleRows.find((type) => type.id === preferred)?.id ?? visibleRows[0]?.id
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
    <section className={styles.page} aria-label="产品服务费用">
      <section className={styles.types} aria-label="服务类型">
        <DataListLayout
          loading={loading}
          interactionBlocked={blocked}
          tableViewportRef={viewport}
          filters={
            <Controls
              title="服务类型"
              disabled={blocked}
              draft={draft}
              setDraft={setDraft}
              search={(keyword) => changePage({ ...query, keyword, page: 1 })}
            />
          }
          table={
            visible.length
              ? visible.map((type) => (
                  <div
                    key={type.id}
                    className={styles.typeRow}
                    data-selected={selected?.id === type.id}
                  >
                    <button
                      type="button"
                      className={styles.typeButton}
                      aria-pressed={selected?.id === type.id}
                      onClick={() => {
                        selectedIdRef.current = type.id
                        setSelectedId(type.id)
                      }}
                      title={typeLabel(type)}
                    >
                      <strong>{type.nameCn}</strong>
                      <span>
                        {type.servKindNameCn} · {type.code}
                      </span>
                    </button>
                  </div>
                ))
              : !blocked && (
                  <Empty
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    description={query.keyword ? '未找到匹配的服务类型' : '暂无服务类型'}
                  />
                )
          }
          pagination={<Pager query={query} total={filtered.length} change={changePage} compact />}
          loadingOverlay={
            <Overlay loading={loading} error={error} retry={() => setReload({ ...reload })} />
          }
        />
      </section>
      <CostPanel
        key={selected?.id}
        type={selected}
        types={types}
        blocked={blocked}
        locate={(target) => changePage(query, types, target)}
      />
    </section>
  )
}

function CostPanel({
  type,
  types,
  blocked,
  locate
}: {
  type: ServTypeViewDto | undefined
  types: ServTypeViewDto[]
  blocked: boolean
  locate: (id: number) => void
}) {
  const compact = useMediaQuery('(max-width: 1280px)')
  const narrow = useMediaQuery('(max-width: 900px)')
  const typeId = type?.id
  const [query, setQuery] = useState(initialQuery)
  const [draft, setDraft] = useState('')
  const [editing, setEditing] = useState<ServCostDto | null>()
  const [feeItems, setFeeItems] = useState<FeeItemDto[]>([])
  const request = useMemo(
    () => ({ typeId, page: query.page, size: query.size, keyword: query.keyword }),
    [typeId, query.page, query.size, query.keyword]
  )
  const [loaded, setLoaded] = useState<{
    request: typeof request
    failed: boolean
    data: { items: ServCostDto[]; total: number }
  }>()
  const loading = typeId !== undefined && loaded?.request !== request
  const error = loaded?.request === request && loaded.failed ? '数据加载失败，请重试' : ''
  const data = loaded?.request === request && !loaded.failed ? loaded.data : { items: [], total: 0 }
  const viewport = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let cancelled = false
    loadFeeItems()
      .then((rows) => {
        if (!cancelled) setFeeItems(rows)
      })
      .catch((error: unknown) => {
        if (!cancelled && error instanceof Error && error.message.startsWith('费用项目')) {
          message.error(error.message)
        }
      })
    return () => {
      cancelled = true
    }
  }, [])

  function feeName(id: number) {
    const item = feeItems.find((row) => row.id === id)
    return item ? feeLabel(item) : String(id)
  }

  useEffect(() => {
    if (request.typeId === undefined) return
    const typeId = request.typeId
    let cancelled = false
    const current = request
    servCostApi
      .page({
        servTypeId: typeId,
        page: current.page,
        size: current.size,
        ...(current.keyword ? { keyword: current.keyword } : {})
      })
      .then((page) => {
        if (cancelled) return
        if (page.items.some((item) => item.servTypeId !== current.typeId))
          throw new Error('费用所属服务类型不匹配')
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
    { dataIndex: 'feeItemId', title: '费用项目' },
    { dataIndex: 'sortIndex', title: '排序' },
    { dataIndex: 'payType', title: '缴费类型' },
    { dataIndex: 'isNecessary', title: '是否必缴' },
    { dataIndex: 'remark', title: '备注' }
  ]
  const fields = narrow
    ? columns.toSorted(
        (a, b) => Number(b.dataIndex === 'feeItemId') - Number(a.dataIndex === 'feeItemId')
      )
    : columns
  const tableColumns = [
    ...fields.map((column) => ({
      ...column,
      ellipsis: true,
      width: boolColumns.has(column.dataIndex) || column.dataIndex === 'sortIndex' ? 88 : 144,
      render: (value: unknown) =>
        column.dataIndex === 'feeItemId' && typeof value === 'number'
          ? feeName(value)
          : boolColumns.has(column.dataIndex)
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
      render: (_: unknown, row: ServCostDto) => (
        <Actions
          row={row}
          name={feeName(row.feeItemId)}
          edit={() => setEditing(row)}
          removed={() => setQuery((current) => ({ ...current }))}
        />
      )
    }
  ]
  const createValues = servCostToForm()
  const initial = editing
    ? servCostToForm(editing)
    : { ...createValues, servTypeId: typeId ?? null }

  return (
    <section className={styles.items} aria-label="费用">
      <DataListLayout
        loading={loading}
        interactionBlocked={blocked || loading || !!error}
        tableViewportRef={viewport}
        filters={
          <Controls
            title="费用"
            name={type?.nameCn}
            disabled={!type || blocked || loading}
            draft={draft}
            setDraft={setDraft}
            search={(keyword) => setQuery({ ...query, keyword, page: 1 })}
            create={() => setEditing(null)}
          />
        }
        table={
          type ? (
            <Table<ServCostDto>
              className={common.resultTable ?? ''}
              rowKey="id"
              tableLayout="fixed"
              size="middle"
              columns={tableColumns}
              dataSource={data.items}
              pagination={false}
              scroll={{ x: 1100 }}
              locale={{
                emptyText: (
                  <Empty
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    description={query.keyword ? '未找到匹配的费用' : '该服务类型暂无费用'}
                  />
                )
              }}
            />
          ) : (
            !blocked && (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="请先选择服务类型" />
            )
          )
        }
        pagination={<Pager query={query} total={data.total} change={setQuery} compact={compact} />}
        loadingOverlay={
          <Overlay loading={loading} error={error} retry={() => setQuery({ ...query })} />
        }
      />
      {editing !== undefined && (
        <EditDialog<ServCostForm>
          title="费用"
          editing={editing}
          initial={initial}
          onCancel={() => setEditing(undefined)}
          onSave={async (values) => {
            if (editing) await servCostApi.update(editing.id, servCostToUpdate(values))
            else await servCostApi.create(servCostToCreate(values))
            message.success('保存成功')
            const nextType = typeof values.servTypeId === 'number' ? values.servTypeId : typeId
            setEditing(undefined)
            if (nextType !== undefined && nextType !== typeId) locate(nextType)
            else if (editing) setQuery({ ...query })
            else {
              setDraft('')
              setQuery({ ...query, keyword: '', page: 1 })
            }
          }}
        >
          <Form.Item
            name="servTypeId"
            label="产品服务"
            rules={[{ required: true, message: '请选择产品服务' }]}
          >
            <Select
              options={types.map((row) => ({ value: row.id, label: typeLabel(row) }))}
              showSearch={{ optionFilterProp: 'label' }}
              placeholder="搜索服务类型名称或编码"
              notFoundContent="未找到匹配的服务类型"
            />
          </Form.Item>
          <Form.Item
            name="feeItemId"
            label="费用项目"
            rules={[{ required: true, message: '请选择费用项目' }]}
          >
            <Select
              options={feeItems.map((row) => ({ value: row.id, label: feeLabel(row) }))}
              showSearch={{ optionFilterProp: 'label' }}
              placeholder="搜索费用项目名称"
              notFoundContent="未找到匹配的费用项目"
            />
          </Form.Item>
          <Form.Item
            name="sortIndex"
            label="排序"
            rules={[{ required: true, message: '请填写排序' }]}
          >
            <InputNumber style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item
            name="payType"
            label="缴费类型"
            rules={[{ required: true, message: '请填写缴费类型' }]}
          >
            <InputNumber style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="isNecessary" label="是否必缴" valuePropName="checked">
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
