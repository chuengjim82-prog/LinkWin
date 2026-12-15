import { usePartners, usePartnerSearch } from '@/components/usePartners'
import { loadAll } from '@/api/loadAll'
import { usePagedList } from '@/components/usePagedList'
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
  DownOutlined,
  EditOutlined,
  PlusOutlined,
  UpOutlined
} from '@ant-design/icons'
import { api } from '@/api'
import DataListLayout from '@/components/DataListLayout'
import common from './ResourcePage.module.css'
import styles from './BjTemplatePage.module.css'

type Kind = { id: number; code: string; nameCn: string }
type Currency = { code: string; name: string }
type Serv3Name = { id: number; servKindId: number; nameCn: string }
type FeeItem = { id: number; nameCn: string }
type Template = { id: number; bjCode: string; bjName: string; servKindId: number }
type Quote = {
  id: number
  statusi: number
  statuss: string
  bjCode: string
  bjName: string
  xsBjTplId: number
  customerId: number
  servKindId: number
  settType: string
  currency: string
  quoDate: string
  begDate: string
  endDate: string
  remark?: string
}
type QuoteItem = {
  id: number
  xsBjInfoId: number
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
  customerId?: number
  xsBjTplId?: number
  servKindId?: number
  settType: string
  currency: string
  quoDate: string
  begDate: string
  endDate: string
  statusi: number
  statuss: string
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

const infoApi = '/bzss/api/finsxs/bj-infos'
const itemApi = '/bzss/api/finsxs/bj-items'
const settTypes = [
  { value: 'Ticket', label: '票结' },
  { value: 'week', label: '周结' },
  { value: 'Moon', label: '月结' }
]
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

function todayText() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

function quoteNo(customerCode?: string, kindCode?: string) {
  return `BJ_${customerCode?.trim() || 'xxxx'}_${kindCode?.trim() || 'pppp'}_${todayText().slice(2).replaceAll('-', '')}`
}

function dateText(value?: string) {
  return value ? value.slice(0, 10) : ''
}

function dateBody(value: string) {
  return `${value}T00:00:00`
}

export function BjQuotePage() {
  const location = useLocation()
  return location.pathname === '/bj-quotes' ? <QuoteList /> : <QuoteEditor />
}

function QuoteList() {
  const navigate = useNavigate()
  const [draft, setDraft] = useState('')
  const { rows, total, page, pageSize, setPage, setPageSize, setKeyword, loading, error, refresh } =
    usePagedList<Quote>(infoApi)
  const [kinds, setKinds] = useState<Kind[]>([])
  const customers = usePartners(
    'customer',
    rows.map((row) => row.customerId)
  )
  useEffect(() => {
    void loadAll<Kind>('/bzss/api/base/serv1-kind')
      .then(setKinds)
      .catch(() => setKinds([]))
  }, [])
  const kindName = (id: number) => kinds.find((item) => item.id === id)?.nameCn ?? String(id)
  const customerName = (id: number) => {
    const customer = customers.find((item) => item.id === id)
    return customer ? `${customer.code}-${customer.nameCn}` : String(id)
  }
  const settName = (value: string) => settTypes.find((item) => item.value === value)?.label ?? value

  async function remove(row: Quote) {
    try {
      await api(`${infoApi}/${row.id}`, { method: 'DELETE' })
      message.success('删除成功')
      refresh()
    } catch (error) {
      fail(error, '删除失败')
    }
  }

  return (
    <section className={styles.page} aria-label="销售报价管理">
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
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => navigate('/bj-quotes/new')}
            >
              新增
            </Button>
            <Input
              className={common.keywordInput}
              allowClear
              placeholder="请输入关键字"
              aria-label="销售报价关键字"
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
          <Table<Quote>
            className={common.resultTable}
            rowKey="id"
            size="middle"
            dataSource={rows}
            pagination={false}
            scroll={{ x: 1200 }}
            locale={{
              emptyText: (
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description={
                    error ? (
                      <span role="alert">
                        {error} <Button onClick={refresh}>重新加载</Button>
                      </span>
                    ) : (
                      '暂无销售报价'
                    )
                  }
                />
              )
            }}
            columns={[
              { title: '报价单号', dataIndex: 'bjCode', width: 220 },
              { title: '报价名称', dataIndex: 'bjName', ellipsis: true },
              {
                title: '客户',
                dataIndex: 'customerId',
                width: 180,
                ellipsis: true,
                render: customerName
              },
              { title: '产品类别', dataIndex: 'servKindId', width: 120, render: kindName },
              { title: '结算类型', dataIndex: 'settType', width: 90, render: settName },
              { title: '结算币种', dataIndex: 'currency', width: 90 },
              { title: '报价日期', dataIndex: 'quoDate', width: 110, render: dateText },
              { title: '状态', dataIndex: 'statuss', width: 90 },
              { title: '备注', dataIndex: 'remark', ellipsis: true },
              {
                title: '操作',
                width: 112,
                align: 'center',
                fixed: 'right',
                render: (_, row) => (
                  <Space size={4}>
                    <Tooltip title="编辑">
                      <Button
                        type="text"
                        size="small"
                        className={common.editButton}
                        icon={<EditOutlined />}
                        aria-label="编辑"
                        onClick={() => navigate(`/bj-quotes/${row.id}`)}
                      />
                    </Tooltip>
                    <Popconfirm title="确认删除？" onConfirm={() => remove(row)}>
                      <Tooltip title="删除" placement="left">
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

function QuoteEditor() {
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
  const partners = usePartnerSearch('customer', Form.useWatch('customerId', form))
  const [currencies, setCurrencies] = useState<Currency[]>([])
  const [templates, setTemplates] = useState<Template[]>([])
  const [types, setTypes] = useState<Serv3Name[]>([])
  const [fees, setFees] = useState<FeeItem[]>([])
  const [items, setItems] = useState<QuoteItem[]>([])
  const [itemEditing, setItemEditing] = useState<QuoteItem | null>()
  const servKindId = Form.useWatch('servKindId', form)
  const statusi = Form.useWatch('statusi', form)

  const loadItems = useCallback(async (quoteId: number) => {
    setItems(await loadAll<QuoteItem>(itemApi, { xsBjInfoId: String(quoteId) }))
  }, [])

  useEffect(() => {
    let cancelled = false
    void Promise.all([
      loadAll<Kind>('/bzss/api/base/serv1-kind'),
      loadAll<Currency>('/base/api/base/currency'),
      loadAll<Template>('/bzss/api/finsxs/bj-tpl-infos'),
      loadAll<Serv3Name>('/bzss/api/base/serv3-name'),
      loadAll<FeeItem>('/bzss/api/base/fee-item')
    ])
      .then(([kindRows, currencyRows, templateRows, typeRows, feeRows]) => {
        if (cancelled) return
        setKinds(kindRows)
        setCurrencies(currencyRows)
        setTemplates(templateRows)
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
      const today = todayText()
      const code = quoteNo()
      form.setFieldsValue({
        bjCode: code,
        bjName: code,
        settType: 'Ticket',
        currency: 'CNY',
        quoDate: today,
        begDate: today,
        endDate: today,
        statusi: 1,
        statuss: '草稿',
        remark: ''
      })
      return
    }
    let cancelled = false
    setLoading(true)
    void api<Quote>(`${infoApi}/${id}`)
      .then((row) => {
        if (cancelled) return
        form.setFieldsValue({
          ...row,
          quoDate: dateText(row.quoDate),
          begDate: dateText(row.begDate),
          endDate: dateText(row.endDate)
        })
        return loadItems(id)
      })
      .catch((error: unknown) => fail(error, '加载报价单失败'))
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [form, id, loadItems])

  function refreshCode(customerId?: number, servKindId?: number) {
    if (id) return
    const customer = customerId ? partners.items.get(customerId) : undefined
    const kind = kinds.find((item) => item.id === servKindId)
    const next = quoteNo(customer?.code, kind?.code)
    const currentCode = form.getFieldValue('bjCode') as string
    const currentName = form.getFieldValue('bjName') as string
    form.setFieldsValue({
      bjCode: currentCode?.includes('xxxx') || currentCode?.includes('pppp') ? next : currentCode,
      bjName: currentName?.includes('xxxx') || currentName?.includes('pppp') ? next : currentName
    })
  }

  function bodyFrom(values: InfoValues, nextStatus?: { statusi: number; statuss: string }) {
    return {
      ...values,
      statusi: nextStatus?.statusi ?? values.statusi,
      statuss: nextStatus?.statuss ?? values.statuss,
      quoDate: dateBody(values.quoDate),
      begDate: dateBody(values.begDate),
      endDate: dateBody(values.endDate),
      remark: values.remark?.trim() || null
    }
  }

  async function saveInfo(values: InfoValues) {
    if (!values.customerId || !values.xsBjTplId || !values.servKindId) {
      message.error('请完整填写客户、报价模版和产品类别')
      return
    }
    setSaving(true)
    try {
      const body = bodyFrom(values)
      if (id) {
        await api(`${infoApi}/${id}`, { method: 'PUT', body: JSON.stringify(body) })
        message.success('更新成功')
      } else {
        const created = await api<number>(infoApi, { method: 'POST', body: JSON.stringify(body) })
        message.success('添加成功')
        navigate(`/bj-quotes/${created}`, { replace: true })
      }
    } catch (error) {
      fail(error, '保存失败')
    } finally {
      setSaving(false)
    }
  }

  async function submitReview() {
    const values = await form.validateFields()
    setSaving(true)
    try {
      await api(`${infoApi}/${id}`, {
        method: 'PUT',
        body: JSON.stringify(bodyFrom(values, { statusi: 2, statuss: '待审核' }))
      })
      form.setFieldsValue({ statusi: 2, statuss: '待审核' })
      message.success('提交成功')
    } catch (error) {
      fail(error, '提交审核失败')
    } finally {
      setSaving(false)
    }
  }

  async function saveItem(values: ItemValues) {
    if (!id || !values.servTypeId || !values.feeItemId) return
    const body = { ...values, xsBjInfoId: id, remark: values.remark?.trim() || null }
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

  async function removeItem(row: QuoteItem) {
    if (!id) return
    try {
      await api(`${itemApi}/${row.id}`, { method: 'DELETE' })
      message.success('删除成功')
      await loadItems(id)
    } catch (error) {
      fail(error, '删除明细失败')
    }
  }

  const typeOptions = types.filter((item) => !servKindId || item.servKindId === servKindId)

  return (
    <section className={styles.editor} aria-label={id ? '编辑报价单' : '新增报价单'}>
      <div className={styles.toolbar}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/bj-quotes')}>
          返回列表
        </Button>
        <h1>{id ? '编辑报价单' : '新增报价单'}</h1>
        {id && statusi === 1 ? (
          <Button
            type="primary"
            style={{ justifySelf: 'end' }}
            loading={saving}
            onClick={() => void submitReview()}
          >
            提交审核
          </Button>
        ) : (
          <span />
        )}
      </div>
      <Spin spinning={loading}>
        <div className={styles.panel}>
          <div className={styles.panelHead}>
            <h2>报价单基本信息</h2>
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
                <Form.Item
                  label="报价单号"
                  name="bjCode"
                  rules={[{ required: true, message: '请输入报价单号' }]}
                >
                  <Input placeholder="请输入报价单编号" />
                </Form.Item>
                <Form.Item
                  label="报价名称"
                  name="bjName"
                  rules={[{ required: true, message: '请输入报价名称' }]}
                >
                  <Input placeholder="请输入报价单名称" />
                </Form.Item>
                <Form.Item
                  label="客户名称"
                  name="customerId"
                  rules={[{ required: true, message: '请选择客户' }]}
                >
                  <Select
                    {...partners.props}
                    placeholder="请选择客户"
                    onChange={(value) => refreshCode(value, form.getFieldValue('servKindId'))}
                  />
                </Form.Item>
                <Form.Item
                  label="结算类型"
                  name="settType"
                  rules={[{ required: true, message: '请选择结算类型' }]}
                >
                  <Select placeholder="请选择结算类型" options={settTypes} />
                </Form.Item>
                <Form.Item
                  label="报价模版"
                  name="xsBjTplId"
                  rules={[{ required: true, message: '请选择报价模版' }]}
                >
                  <Select
                    placeholder="请选择报价模版"
                    showSearch
                    optionFilterProp="label"
                    options={templates.map((item) => ({
                      value: item.id,
                      label: item.bjName || item.bjCode
                    }))}
                    onChange={(value) => {
                      const template = templates.find((item) => item.id === value)
                      if (!template) return
                      form.setFieldValue('servKindId', template.servKindId)
                      refreshCode(form.getFieldValue('customerId'), template.servKindId)
                    }}
                  />
                </Form.Item>
                <Form.Item
                  label="产品类别"
                  name="servKindId"
                  rules={[{ required: true, message: '请选择产品类别' }]}
                >
                  <Select
                    placeholder="请选择产品类别"
                    showSearch
                    optionFilterProp="label"
                    options={kinds.map((item) => ({ value: item.id, label: item.nameCn }))}
                    onChange={(value) => refreshCode(form.getFieldValue('customerId'), value)}
                  />
                </Form.Item>
                <Form.Item
                  label="结算币种"
                  name="currency"
                  rules={[{ required: true, message: '请选择结算币种' }]}
                >
                  <Select
                    placeholder="请选择结算币种"
                    options={currencies.map((item) => ({ value: item.code, label: item.code }))}
                  />
                </Form.Item>
                <Form.Item label="状态" name="statuss">
                  <Input disabled />
                </Form.Item>
                <Form.Item name="statusi" hidden>
                  <Input />
                </Form.Item>
                <Form.Item
                  label="报价日期"
                  name="quoDate"
                  rules={[{ required: true, message: '请选择报价日期' }]}
                >
                  <Input type="date" />
                </Form.Item>
                <Form.Item
                  label="开始日期"
                  name="begDate"
                  rules={[{ required: true, message: '请选择开始日期' }]}
                >
                  <Input type="date" />
                </Form.Item>
                <Form.Item
                  label="结束日期"
                  name="endDate"
                  rules={[{ required: true, message: '请选择结束日期' }]}
                >
                  <Input type="date" />
                </Form.Item>
                <Form.Item className={styles.wide} label="备注" name="remark">
                  <Input.TextArea rows={3} placeholder="请输入备注" />
                </Form.Item>
              </div>
              <div className={styles.actions}>
                <Button type="primary" htmlType="submit" loading={saving}>
                  保存报价单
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
          <Table<QuoteItem>
            rowKey="id"
            size="middle"
            dataSource={items}
            pagination={false}
            scroll={{ x: 1100 }}
            locale={{
              emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无报价明细" />
            }}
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
              {
                title: '含税',
                dataIndex: 'withTax',
                width: 70,
                render: (value: boolean) => (value ? '是' : '否')
              },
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
                      <Button
                        type="text"
                        size="small"
                        danger
                        icon={<DeleteOutlined />}
                        aria-label="删除明细"
                      />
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
        okButtonProps={{ htmlType: 'submit', form: 'bj-quote-item-form' }}
        onCancel={() => setItemEditing(undefined)}
        destroyOnHidden
      >
        <Form<ItemValues>
          id="bj-quote-item-form"
          form={itemForm}
          layout="horizontal"
          labelCol={{ flex: '96px' }}
          colon={false}
          onFinish={(values) => void saveItem(values)}
        >
          <div className={styles.grid}>
            <Form.Item
              label="服务类型"
              name="servTypeId"
              rules={[{ required: true, message: '请选择服务类型' }]}
            >
              <Select
                placeholder="请选择服务类型"
                options={typeOptions.map((item) => ({ value: item.id, label: item.nameCn }))}
                showSearch
                optionFilterProp="label"
              />
            </Form.Item>
            <Form.Item
              label="费用项目"
              name="feeItemId"
              rules={[{ required: true, message: '请选择费用项目' }]}
            >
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
