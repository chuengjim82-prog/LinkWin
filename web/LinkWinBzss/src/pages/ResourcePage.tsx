import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Empty, Form, Input, InputNumber, Modal, Pagination, Popconfirm, Space, Spin, Switch, Table, Tooltip, message } from 'antd'
import { DeleteOutlined, EditOutlined, InboxOutlined, PlusOutlined } from '@ant-design/icons'
import { ApiError, api } from '@/api'
import CountrySelect, { useCountries } from '@/components/CountrySelect'
import DataListLayout from '@/components/DataListLayout'
import type { FieldDef, ResourceDef } from '@/resources'
import { clearSession } from '@/session'
import styles from './ResourcePage.module.css'

type Row = { id: number } & Record<string, unknown>
type Page = { total: number; items: Row[] }
type FormValues = Record<string, string | number | boolean | null | undefined>

export function ResourcePage({ resource }: { resource: ResourceDef }) {
  const navigate = useNavigate()
  const queryButtonRef = useRef<HTMLButtonElement>(null)
  const [draft, setDraft] = useState('')
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [loading, setLoading] = useState(false)
  const [rows, setRows] = useState<Row[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [total, setTotal] = useState(0)
  const [editing, setEditing] = useState<Row | null | undefined>(undefined)
  const [initialValues, setInitialValues] = useState<FormValues>({})
  const [saving, setSaving] = useState(false)
  const countryField = resource.fields.find((field) => field.control === 'country')
  const countries = useCountries(Boolean(countryField))
  const [form] = Form.useForm<FormValues>()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const query = new URLSearchParams({ page: String(page), size: String(pageSize) })
      if (keyword.trim()) query.set('keyword', keyword.trim())
      const data = await api<Page>(`${resource.apiRoot ?? '/bzss/api'}${resource.path}?${query.toString()}`)
      setRows(data.items ?? [])
      setTotal(data.total ?? 0)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        clearSession()
        navigate('/login', { replace: true })
        return
      }
      message.error(error instanceof Error ? error.message : '加载失败')
    } finally {
      setLoading(false)
    }
  }, [keyword, navigate, page, pageSize, resource.path])

  useEffect(() => {
    void load()
  }, [load])

  function openCreate() {
    const values: FormValues = {}
    for (const field of resource.fields) {
      if (field.defaultValue !== undefined) values[field.name] = field.defaultValue
    }
    setInitialValues(values)
    setEditing(null)
  }

  function openEdit(row: Row) {
    const values: FormValues = {}
    for (const field of resource.fields) values[field.name] = toFormValue(field, row[field.name])
    setInitialValues(values)
    setEditing(row)
  }

  async function save(values: FormValues) {
    const body: Record<string, unknown> = {}
    for (const field of resource.fields) body[field.name] = normalize(field, values[field.name])
    setSaving(true)
    try {
      if (editing) {
        await api(`${resource.apiRoot ?? '/bzss/api'}${resource.path}/${editing.id}`, { method: 'PUT', body: JSON.stringify(body) })
      } else {
        await api(`${resource.apiRoot ?? '/bzss/api'}${resource.path}`, { method: 'POST', body: JSON.stringify(body) })
      }
      setEditing(undefined)
      message.success('保存成功')
      await load()
    } catch (error) {
      message.error(error instanceof Error ? error.message : '保存失败')
    } finally {
      setSaving(false)
    }
  }

  async function remove(row: Row) {
    try {
      await api(`${resource.apiRoot ?? '/bzss/api'}${resource.path}/${row.id}`, { method: 'DELETE' })
      message.success('删除成功')
      await load()
    } catch (error) {
      message.error(error instanceof Error ? error.message : '删除失败')
    }
  }

  const columns = [
    ...resource.columns.map((column) => ({
      dataIndex: column.dataIndex,
      title: column.title,
      width: 160,
      ellipsis: true,
      render: (value: unknown) => {
        if (column.dataIndex !== countryField?.name) return displayValue(resource, column.dataIndex, value)
        if (value == null) return '—'
        if (countries.error) return '加载失败'
        if (!countries.options) return '加载中…'
        const country = countries.options.find((option) => option.value === value)
        return country ? <Tooltip title={country.label}>{country.label}</Tooltip> : '国家不可用'
      }
    })),
    {
      title: '操作',
      key: 'actions',
      width: 112,
      fixed: 'right' as const,
      align: 'center' as const,
      className: styles.actionColumn,
      render: (_: unknown, row: Row) => (
        <Space size={4}>
          <Tooltip title="编辑">
            <Button
              type="text"
              size="small"
              className={styles.editButton}
              icon={<EditOutlined />}
              aria-label="编辑"
              onClick={() => openEdit(row)}
            />
          </Tooltip>
          <Popconfirm title="确认删除？" onConfirm={() => remove(row)}>
            <Tooltip title="删除">
              <Button
                type="text"
                size="small"
                className={styles.deleteButton}
                icon={<DeleteOutlined />}
                aria-label="删除"
                danger
              />
            </Tooltip>
          </Popconfirm>
        </Space>
      )
    }
  ]

  return (
    <section className={styles.page} aria-label={`${resource.title}管理`}>
      <DataListLayout
        loading={loading}
        interactionBlocked={loading}
        focusReturnRef={queryButtonRef}
        filters={
          <form
            className={styles.searchBar}
            onSubmit={(event) => {
              event.preventDefault()
              setPage(1)
              setKeyword(draft)
            }}
          >
            <Input
              className={styles.keywordInput}
              aria-label="关键字"
              allowClear
              placeholder="请输入关键字"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
            />
            <div className={styles.searchActions}>
              <Button
                onClick={() => {
                  setDraft('')
                  setPage(1)
                  setKeyword('')
                }}
              >
                重置
              </Button>
              <Button ref={queryButtonRef} type="primary" htmlType="submit">
                查询
              </Button>
            </div>
          </form>
        }
        toolbar={
          <>
            <Button type="primary" icon={<PlusOutlined aria-hidden />} disabled={loading} onClick={openCreate}>
              新增
            </Button>
            {countries.error && (
              <Button onClick={countries.retry} title={countries.error}>重新加载国家</Button>
            )}
          </>
        }
        table={
          <Table<Row>
            className={styles.resultTable}
            tableLayout="fixed"
            rowKey="id"
            size="middle"
            columns={columns}
            dataSource={rows}
            rowClassName={(row) => (row.id === selectedId ? (styles.selectedRow ?? '') : '')}
            onRow={(row) => ({
              onClick: () => setSelectedId(row.id),
              'aria-selected': row.id === selectedId
            })}
            pagination={false}
            scroll={{ x: resource.columns.length * 160 + 112 }}
            locale={{
              emptyText: (
                <Empty image={<InboxOutlined className={styles.emptyImage} aria-hidden />} description="暂无数据" />
              )
            }}
          />
        }
        pagination={
          total > 0 ? (
            <Pagination
              size="small"
              current={page}
              pageSize={pageSize}
              total={total}
              showSizeChanger
              showQuickJumper
              disabled={loading}
              showTotal={(count, range) => `第 ${range[0]}–${range[1]} 条 / 总共 ${count} 条`}
              onChange={(nextPage, nextSize) => {
                setPageSize(nextSize)
                setPage(nextSize === pageSize ? nextPage : 1)
              }}
            />
          ) : null
        }
        loadingOverlay={
          loading ? (
            <div className={styles.loadingMask} role="status">
              <Spin size="large" />
              <span>正在加载中</span>
            </div>
          ) : null
        }
      />
      <Modal
        title={editing ? `编辑${resource.title}` : `新增${resource.title}`}
        open={editing !== undefined}
        width={560}
        centered
        className={styles.editDialog}
        classNames={{ container: styles.dialogContainer, body: styles.dialogBody }}
        confirmLoading={saving}
        okButtonProps={{ htmlType: 'submit', form: `${resource.key}-edit-form` }}
        onCancel={() => {
          if (!saving) setEditing(undefined)
        }}
        destroyOnHidden
      >
        <Form
          id={`${resource.key}-edit-form`}
          form={form}
          key={editing ? String(editing.id) : 'create'}
          clearOnDestroy={resource.key === 'cities'}
          initialValues={initialValues}
          layout="horizontal"
          colon={false}
          labelAlign="start"
          labelCol={{ flex: '96px' }}
          wrapperCol={{ flex: 'auto' }}
          size="small"
          className={styles.editForm}
          requiredMark={(label, { required }) =>
            required ? (
              <>
                {label}
                <span className={styles.requiredMark} aria-hidden="true">
                  *
                </span>
              </>
            ) : (
              label
            )
          }
          onFinish={save}
        >
          {resource.fields.map((field) => (
            <Form.Item
              key={field.name}
              name={field.name}
              label={field.label}
              rules={field.required ? [{ required: true, message: field.control === 'country' ? '请选择国家' : `请填写${field.label}` }] : undefined}
              valuePropName={field.type === 'bool' ? 'checked' : 'value'}
            >
              {field.control === 'country' ? (
                <CountrySelect countries={countries} />
              ) : field.type === 'number' ? (
                <InputNumber style={{ width: '100%' }} />
              ) : field.type === 'bool' ? (
                <Switch />
              ) : field.type === 'date' ? (
                <Input type="date" />
              ) : (
                <Input />
              )}
            </Form.Item>
          ))}
        </Form>
      </Modal>
    </section>
  )
}

function displayValue(resource: ResourceDef, name: string, value: unknown) {
  if (typeof value === 'boolean') return value ? '是' : '否'
  const field = resource.fields.find((item) => item.name === name)
  if (field?.type === 'date' && typeof value === 'string') return value.slice(0, 10)
  return value ?? ''
}

function toFormValue(field: FieldDef, value: unknown): FormValues[string] {
  if (field.type === 'date' && typeof value === 'string') return value.slice(0, 10)
  return value as FormValues[string]
}

function normalize(field: FieldDef, value: FormValues[string]) {
  if (field.type === 'bool') return Boolean(value)
  if (field.type === 'number') {
    if (value === undefined || value === null || value === '') return null
    return Number(value)
  }
  if (field.type === 'date') {
    if (typeof value !== 'string' || value.trim() === '') return null
    return `${value.trim()}T00:00:00`
  }
  if (typeof value !== 'string' || value.trim() === '') return field.required ? '' : null
  return value.trim()
}
