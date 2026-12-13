import { useCallback, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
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
  Space,
  Spin,
  Switch,
  Table,
  Tooltip,
  message
} from 'antd'
import {
  ArrowLeftOutlined,
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
  UpOutlined,
  DownOutlined
} from '@ant-design/icons'
import { ApiError, api } from '@/api'
import DataListLayout from '@/components/DataListLayout'
import common from './ResourcePage.module.css'
import styles from './BjTemplatePage.module.css'

type Page<T> = { items: T[]; total: number }
type Kind = { id: number; nameCn: string }
type ServType = { id: number; kindId: number; nameCn: string }
type FeeItem = { id: number; nameCn: string }
type Template = {
  id: number
  bjCode: string
  bjName: string
  servKindId: number
  remark?: string
  isActived: boolean
}
type TemplateItem = {
  id: number
  cgBjTplId: number
  servTypeId: number
  feeItemId: number
  isPayOn: boolean
  begQty: number
  endQty: number
  price: number
  currency: number
  unit: string
  withTax: boolean
  taxRate: number
  remark?: string
}
type InfoValues = {
  bjCode: string
  bjName: string
  servKindId?: number
  isActived: boolean
  remark?: string
}
type ItemValues = {
  servTypeId?: number
  feeItemId?: number
  isPayOn: boolean
  begQty: number
  endQty: number
  price: number
  currency: number
  unit: string
  withTax: boolean
  taxRate: number
  remark?: string
}

const infoApi = '/bzss/api/finscg/bj-tpl-infos'
const itemApi = '/bzss/api/finscg/bj-tpl-items'
const emptyItem: ItemValues = {
  isPayOn: false,
  begQty: 0,
  endQty: 0,
  price: 0,
  currency: 0,
  unit: '',
  withTax: false,
  taxRate: 0,
  remark: ''
}

function fail(error: unknown, fallback: string) {
  message.error(error instanceof Error ? error.message : fallback)
}

async function loadAll<T>(path: string, extra?: Record<string, string>) {
  const rows: T[] = []
  for (let page = 1; ; page++) {
    const query = new URLSearchParams({ page: String(page), size: '200', ...extra })
    const data = await api<Page<T>>(`${path}?${query}`)
    rows.push(...(data.items ?? []))
    if (rows.length >= (data.total ?? 0) || !data.items?.length) return rows
  }
}

export function CgBjTemplatePage() {
  const location = useLocation()
  const editing = location.pathname !== '/cg-bj-templates'
  return editing ? <TemplateEditor /> : <TemplateList />
}

function TemplateList() {
  const navigate = useNavigate()
  const [draft, setDraft] = useState('')
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [loading, setLoading] = useState(false)
  const [rows, setRows] = useState<Template[]>([])
  const [total, setTotal] = useState(0)
  const [kinds, setKinds] = useState<Kind[]>([])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const query = new URLSearchParams({ page: String(page), size: String(pageSize) })
      if (keyword) query.set('keyword', keyword)
      const data = await api<Page<Template>>(`${infoApi}?${query}`)
      setRows(data.items ?? [])
      setTotal(data.total ?? 0)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        navigate('/login', { replace: true })
        return
      }
      fail(error, '加载失败')
    } finally {
      setLoading(false)
    }
  }, [keyword, navigate, page, pageSize])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    void loadAll<Kind>('/base/api/base/serv-kind').then(setKinds).catch(() => setKinds([]))
  }, [])

  const kindName = (id: number) => kinds.find((item) => item.id === id)?.nameCn ?? String(id)

  async function remove(row: Template) {
    try {
      await api(`${infoApi}/${row.id}`, { method: 'DELETE' })
      message.success('删除成功')
      await load()
    } catch (error) {
      fail(error, '删除失败')
    }
  }

  return (
    <section className={styles.page} aria-label="采购报价模板">
      <DataListLayout
        loading={loading}
        interactionBlocked={loading}
        filters={
          <form
            className={common.searchBar}
            onSubmit={(event) => {
              event.preventDefault()
              setPage(1)
              setKeyword(draft.trim())
            }}
          >
            <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/cg-bj-templates/new')}>
              新增
            </Button>
            <Input
              className={common.keywordInput}
              allowClear
              placeholder="请输入关键字"
              aria-label="采购报价模板关键字"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
            />
            <div className={common.searchActions}>
              <Button
                onClick={() => {
                  setDraft('')
                  setPage(1)
                  setKeyword('')
                }}
              >
                重置
              </Button>
              <Button type="primary" htmlType="submit">
                查询
              </Button>
            </div>
          </form>
        }
        table={
          <Table<Template>
            className={common.resultTable}
            rowKey="id"
            size="middle"
            dataSource={rows}
            pagination={false}
            locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无采购报价模板" /> }}
            columns={[
              { title: '模版单号', dataIndex: 'bjCode', width: 160 },
              { title: '模板名称', dataIndex: 'bjName', ellipsis: true },
              { title: '产品类别', dataIndex: 'servKindId', width: 160, render: kindName },
              { title: '启用', dataIndex: 'isActived', width: 80, render: (value: boolean) => (value ? '是' : '否') },
              { title: '备注', dataIndex: 'remark', ellipsis: true },
              {
                title: '操作',
                width: 112,
                align: 'center',
                render: (_, row) => (
                  <Space size={4}>
                    <Tooltip title="编辑">
                      <Button
                        type="text"
                        size="small"
                        className={common.editButton}
                        icon={<EditOutlined />}
                        aria-label="编辑"
                        onClick={() => navigate(`/cg-bj-templates/${row.id}`)}
                      />
                    </Tooltip>
                    <Popconfirm title="确认删除？" onConfirm={() => remove(row)}>
                      <Tooltip title="删除">
                        <Button
                          type="text"
                          size="small"
                          danger
                          className={common.deleteButton}
                          icon={<DeleteOutlined />}
                          aria-label="删除"
                        />
                      </Tooltip>
                    </Popconfirm>
                  </Space>
                )
              }
            ]}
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
              disabled={loading}
              showTotal={(count) => `总共 ${count} 条`}
              onChange={(next, size) => {
                setPageSize(size)
                setPage(size === pageSize ? next : 1)
              }}
            />
          ) : null
        }
        loadingOverlay={
          loading ? (
            <div className={common.loadingMask} role="status">
              <Spin size="large" />
              <span>正在加载中</span>
            </div>
          ) : null
        }
      />
    </section>
  )
}

function TemplateEditor() {
  const navigate = useNavigate()
  const location = useLocation()
  const idText = location.pathname.split('/')[2]
  const id = idText && idText !== 'new' ? Number(idText) : null
  const [form] = Form.useForm<InfoValues>()
  const [itemForm] = Form.useForm<ItemValues>()
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [kinds, setKinds] = useState<Kind[]>([])
  const [types, setTypes] = useState<ServType[]>([])
  const [fees, setFees] = useState<FeeItem[]>([])
  const [items, setItems] = useState<TemplateItem[]>([])
  const [itemEditing, setItemEditing] = useState<TemplateItem | null>()
  const kindId = Form.useWatch('servKindId', form)

  const loadItems = useCallback(async (templateId: number) => {
    setItems(await loadAll<TemplateItem>(itemApi, { cgBjTplId: String(templateId) }))
  }, [])

  useEffect(() => {
    let cancelled = false
    void Promise.all([
      loadAll<Kind>('/base/api/base/serv-kind'),
      loadAll<ServType>('/base/api/base/serv-type'),
      loadAll<FeeItem>('/base/api/base/fee-item')
    ])
      .then(([kindRows, typeRows, feeRows]) => {
        if (cancelled) return
        setKinds(kindRows)
        setTypes(typeRows)
        setFees(feeRows)
      })
      .catch((error: unknown) => fail(error, '基础资料加载失败'))
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!id) {
      form.setFieldsValue({ bjCode: '', bjName: '', isActived: true, remark: '' })
      return
    }
    let cancelled = false
    setLoading(true)
    void api<Template>(`${infoApi}/${id}`)
      .then((row) => {
        if (cancelled) return
        form.setFieldsValue(row)
        return loadItems(id)
      })
      .catch((error: unknown) => fail(error, '加载采购报价模板失败'))
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [form, id, loadItems])

  async function saveInfo(values: InfoValues) {
    if (!values.servKindId) {
      message.error('请选择产品类别')
      return
    }
    setSaving(true)
    try {
      const body = { ...values, remark: values.remark?.trim() || null }
      if (id) {
        await api(`${infoApi}/${id}`, { method: 'PUT', body: JSON.stringify(body) })
        message.success('更新成功')
      } else {
        const created = await api<number>(infoApi, { method: 'POST', body: JSON.stringify(body) })
        message.success('添加成功')
        navigate(`/cg-bj-templates/${created}`, { replace: true })
      }
    } catch (error) {
      fail(error, '保存失败')
    } finally {
      setSaving(false)
    }
  }

  async function saveItem(values: ItemValues) {
    if (!id || !values.servTypeId || !values.feeItemId) return
    const body = {
      ...values,
      cgBjTplId: id,
      remark: values.remark?.trim() || null
    }
    try {
      if (itemEditing) {
        await api(`${itemApi}/${itemEditing.id}`, { method: 'PUT', body: JSON.stringify(body) })
      } else {
        await api(itemApi, { method: 'POST', body: JSON.stringify(body) })
      }
      setItemEditing(undefined)
      message.success('保存成功')
      await loadItems(id)
    } catch (error) {
      fail(error, '保存明细失败')
    }
  }

  async function removeItem(row: TemplateItem) {
    if (!id) return
    try {
      await api(`${itemApi}/${row.id}`, { method: 'DELETE' })
      message.success('删除成功')
      await loadItems(id)
    } catch (error) {
      fail(error, '删除明细失败')
    }
  }

  const typeOptions = types.filter((item) => !kindId || item.kindId === kindId)

  return (
    <section className={styles.editor} aria-label={id ? '编辑采购报价模版' : '新增采购报价模版'}>
      <div className={styles.toolbar}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/cg-bj-templates')}>
          返回列表
        </Button>
        <h1>{id ? '编辑采购报价模版' : '新增采购报价模版'}</h1>
        <span />
      </div>
      <Spin spinning={loading}>
        <div className={styles.panel}>
          <div className={styles.panelHead}>
            <h2>基本信息</h2>
            <Button
              type="link"
              icon={collapsed ? <DownOutlined /> : <UpOutlined />}
              onClick={() => setCollapsed((value) => !value)}
            >
              {collapsed ? '展开' : '收起'}
            </Button>
          </div>
          {!collapsed && (
            <Form<InfoValues>
              form={form}
              layout="horizontal"
              labelCol={{ flex: '96px' }}
              colon={false}
              requiredMark
              onFinish={(values) => void saveInfo(values)}
            >
              <div className={styles.grid}>
                <Form.Item label="模版单号" name="bjCode" rules={[{ required: true, message: '请输入模版单号' }]}>
                  <Input placeholder="请输入模版单号" />
                </Form.Item>
                <Form.Item label="模板名称" name="bjName" rules={[{ required: true, message: '请输入模板名称' }]}>
                  <Input placeholder="请输入模板名称" />
                </Form.Item>
                <Form.Item label="产品类别" name="servKindId" rules={[{ required: true, message: '请选择产品类别' }]}>
                  <Select
                    placeholder="请选择产品类别"
                    options={kinds.map((item) => ({ value: item.id, label: item.nameCn }))}
                    showSearch
                    optionFilterProp="label"
                  />
                </Form.Item>
                <Form.Item label="启用" name="isActived" valuePropName="checked">
                  <Switch />
                </Form.Item>
                <Form.Item className={styles.wide} label="备注" name="remark">
                  <Input.TextArea rows={3} placeholder="请输入备注" />
                </Form.Item>
              </div>
              <div className={styles.actions}>
                <Button type="primary" htmlType="submit" loading={saving}>
                  保存
                </Button>
              </div>
            </Form>
          )}
        </div>
      </Spin>
      {id && (
        <div className={styles.panel}>
          <div className={styles.panelHead}>
            <h2>报价明细</h2>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => {
                itemForm.setFieldsValue(emptyItem)
                setItemEditing(null)
              }}
            >
              新增
            </Button>
          </div>
          <Table<TemplateItem>
            rowKey="id"
            size="middle"
            dataSource={items}
            pagination={false}
            scroll={{ x: 1100 }}
            locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无报价明细" /> }}
            columns={[
              {
                title: '服务类型',
                dataIndex: 'servTypeId',
                render: (value: number) => types.find((item) => item.id === value)?.nameCn ?? value
              },
              {
                title: '费用项目',
                dataIndex: 'feeItemId',
                render: (value: number) => fees.find((item) => item.id === value)?.nameCn ?? value
              },
              {
                title: '代缴',
                dataIndex: 'isPayOn',
                width: 70,
                render: (value: boolean) => (value ? '是' : '否')
              },
              { title: '数量从', dataIndex: 'begQty', width: 90 },
              { title: '数量至', dataIndex: 'endQty', width: 90 },
              { title: '单价', dataIndex: 'price', width: 100 },
              { title: '币种', dataIndex: 'currency', width: 100 },
              { title: '单位', dataIndex: 'unit', width: 80 },
              { title: '含税', dataIndex: 'withTax', width: 70, render: (value: boolean) => (value ? '是' : '否') },
              { title: '税率', dataIndex: 'taxRate', width: 80 },
              { title: '备注', dataIndex: 'remark', ellipsis: true },
              {
                title: '操作',
                width: 100,
                align: 'center',
                fixed: 'right',
                render: (_, row) => (
                  <Space size={4}>
                    <Button
                      type="text"
                      size="small"
                      icon={<EditOutlined />}
                      aria-label="编辑明细"
                      onClick={() => {
                        itemForm.setFieldsValue(row)
                        setItemEditing(row)
                      }}
                    />
                    <Popconfirm title="确认删除这条明细？" onConfirm={() => removeItem(row)}>
                      <Button type="text" size="small" danger icon={<DeleteOutlined />} aria-label="删除明细" />
                    </Popconfirm>
                  </Space>
                )
              }
            ]}
          />
        </div>
      )}
      <Modal
        title={itemEditing ? '编辑报价明细' : '新增报价明细'}
        open={itemEditing !== undefined}
        width={720}
        centered
        okButtonProps={{ htmlType: 'submit', form: 'cg-bj-template-item-form' }}
        onCancel={() => setItemEditing(undefined)}
        destroyOnHidden
      >
        <Form<ItemValues>
          id="cg-bj-template-item-form"
          form={itemForm}
          layout="horizontal"
          labelCol={{ flex: '96px' }}
          colon={false}
          onFinish={(values) => void saveItem(values)}
        >
          <div className={styles.grid}>
            <Form.Item label="服务类型" name="servTypeId" rules={[{ required: true, message: '请选择服务类型' }]}>
              <Select
                placeholder="请选择服务类型"
                options={typeOptions.map((item) => ({ value: item.id, label: item.nameCn }))}
                showSearch
                optionFilterProp="label"
              />
            </Form.Item>
            <Form.Item label="费用项目" name="feeItemId" rules={[{ required: true, message: '请选择费用项目' }]}>
              <Select
                placeholder="请选择费用项目"
                options={fees.map((item) => ({ value: item.id, label: item.nameCn }))}
                showSearch
                optionFilterProp="label"
              />
            </Form.Item>
            <Form.Item label="代缴" name="isPayOn" valuePropName="checked">
              <Switch />
            </Form.Item>
            <Form.Item label="单位" name="unit" rules={[{ required: true, message: '请输入单位' }]}>
              <Input />
            </Form.Item>
            <Form.Item label="数量从" name="begQty">
              <InputNumber style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item label="数量至" name="endQty">
              <InputNumber style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item label="单价" name="price">
              <InputNumber style={{ width: '100%' }} precision={3} />
            </Form.Item>
            <Form.Item label="币种" name="currency">
              <InputNumber style={{ width: '100%' }} precision={3} />
            </Form.Item>
            <Form.Item label="税率" name="taxRate">
              <InputNumber style={{ width: '100%' }} precision={3} />
            </Form.Item>
            <Form.Item label="含税" name="withTax" valuePropName="checked">
              <Switch />
            </Form.Item>
            <Form.Item className={styles.wide} label="备注" name="remark">
              <Input.TextArea rows={2} />
            </Form.Item>
          </div>
        </Form>
      </Modal>
    </section>
  )
}
