import { useCallback, useEffect, useState } from 'react'
import { Button, Form, Input, InputNumber, Modal, Popconfirm, Space, Switch, Table, message } from 'antd'
import { useNavigate } from 'react-router-dom'
import { ApiError, api } from '../api'
import type { FieldDef, ResourceDef } from '../resources'
import { clearSession } from '../session'

type Row = { id: number } & Record<string, unknown>
type Page = { total: number; items: Row[] }
type FormValues = Record<string, string | number | boolean | null | undefined>

export function ResourcePage({ resource }: { resource: ResourceDef }) {
  const navigate = useNavigate()
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [rows, setRows] = useState<Row[]>([])
  const [total, setTotal] = useState(0)
  const [editing, setEditing] = useState<Row | null | undefined>(undefined)
  const [saving, setSaving] = useState(false)
  const [form] = Form.useForm<FormValues>()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const query = new URLSearchParams({ page: String(page), size: '20' })
      if (keyword.trim()) query.set('keyword', keyword.trim())
      const data = await api<Page>(`/api${resource.path}?${query.toString()}`)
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
  }, [keyword, navigate, page, resource.path])

  useEffect(() => {
    void load()
  }, [load])

  function openCreate() {
    form.resetFields()
    setEditing(null)
  }

  function openEdit(row: Row) {
    const values: FormValues = {}
    for (const field of resource.fields) values[field.name] = row[field.name] as FormValues[string]
    form.setFieldsValue(values)
    setEditing(row)
  }

  async function save(values: FormValues) {
    const body: Record<string, unknown> = {}
    for (const field of resource.fields) body[field.name] = normalize(field, values[field.name])
    setSaving(true)
    try {
      if (editing) {
        await api(`/api${resource.path}/${editing.id}`, { method: 'PUT', body: JSON.stringify(body) })
      } else {
        await api(`/api${resource.path}`, { method: 'POST', body: JSON.stringify(body) })
      }
      setEditing(undefined)
      message.success('已保存')
      await load()
    } catch (error) {
      message.error(error instanceof Error ? error.message : '保存失败')
    } finally {
      setSaving(false)
    }
  }

  async function remove(row: Row) {
    try {
      await api(`/api${resource.path}/${row.id}`, { method: 'DELETE' })
      message.success('已删除')
      await load()
    } catch (error) {
      message.error(error instanceof Error ? error.message : '删除失败')
    }
  }

  return (
    <>
      <Space style={{ marginBottom: 16 }}>
        <Input.Search
          allowClear
          placeholder="关键字"
          onSearch={(value) => {
            setPage(1)
            setKeyword(value)
          }}
          style={{ width: 240 }}
        />
        <Button type="primary" onClick={openCreate}>
          新增
        </Button>
      </Space>
      <Table<Row>
        rowKey="id"
        loading={loading}
        dataSource={rows}
        pagination={{ current: page, pageSize: 20, total, onChange: setPage, showSizeChanger: false }}
        columns={[
          ...resource.columns.map((column) => ({
            dataIndex: column.dataIndex,
            title: column.title,
            render: (value: unknown) => (typeof value === 'boolean' ? (value ? '是' : '否') : (value ?? ''))
          })),
          {
            title: '操作',
            render: (_: unknown, row: Row) => (
              <Space>
                <Button type="link" onClick={() => openEdit(row)}>
                  编辑
                </Button>
                <Popconfirm title="删除这条记录？" onConfirm={() => remove(row)}>
                  <Button type="link" danger>
                    删除
                  </Button>
                </Popconfirm>
              </Space>
            )
          }
        ]}
      />
      <Modal
        title={editing ? `编辑${resource.title}` : `新增${resource.title}`}
        open={editing !== undefined}
        confirmLoading={saving}
        onCancel={() => setEditing(undefined)}
        onOk={() => form.submit()}
        destroyOnHidden
      >
        <Form form={form} layout="vertical" onFinish={save}>
          {resource.fields.map((field) => (
            <Form.Item
              key={field.name}
              name={field.name}
              label={field.label}
              rules={field.required ? [{ required: true, message: `请填写${field.label}` }] : undefined}
              valuePropName={field.type === 'bool' ? 'checked' : 'value'}
            >
              {field.type === 'number' ? <InputNumber style={{ width: '100%' }} /> : field.type === 'bool' ? <Switch /> : <Input />}
            </Form.Item>
          ))}
        </Form>
      </Modal>
    </>
  )
}

function normalize(field: FieldDef, value: FormValues[string]) {
  if (field.type === 'bool') return Boolean(value)
  if (field.type === 'number') {
    if (value === undefined || value === null || value === '') return null
    return Number(value)
  }
  if (typeof value !== 'string' || value.trim() === '') return field.required ? '' : null
  return value.trim()
}
