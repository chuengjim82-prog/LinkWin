import BjEditor from './BjEditor'
import { BjItemFields, BjItemCreatePage, type ItemValues } from './BjItemFields'
import BjCreatePage from './BjCreatePage'
import BjList from './BjList'
import { usePartnerSearch } from '@/components/usePartners'
import { loadAll } from '@/api/loadAll'
import { useCallback, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Button, Empty, Form, Input, Modal, Select, Space, Spin, message } from 'antd'
import { api } from '@/api'
import styles from './BjTemplatePage.module.css'

type Kind = { id: number; code: string; nameCn: string }
type Currency = { code: string; name: string }
type Serv2Type = { id: number; servKindId: number; nameCn: string; isActived: boolean }
type Serv3Name = Serv2Type & { isBuy: boolean }
type FeeItem = { id: number; nameCn: string }
type Template = { id: number; bjCode: string; bjName: string; servKindId: number }
type Quote = {
  id: number
  statusi: number
  statuss: string
  bjCode: string
  bjName: string
  cgBjTplId: number
  supplierId: number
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
  cgBjInfoId: number
  servTypeId: number
  servNameId: number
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
  supplierId?: number
  cgBjTplId?: number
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
const infoApi = '/bzss/api/finscg/bj-infos'
const itemApi = '/bzss/api/finscg/bj-items'
const settTypes = [
  { value: 'Ticket', label: '票结' },
  { value: 'week', label: '周结' },
  { value: 'Moon', label: '月结' }
]
function fail(error: unknown, fallback: string) {
  message.error(error instanceof Error ? error.message : fallback)
}

function todayText() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

function quoteNo(supplierCode?: string, kindCode?: string) {
  return `BJ_${supplierCode?.trim() || 'xxxx'}_${kindCode?.trim() || 'pppp'}_${todayText().slice(2).replaceAll('-', '')}`
}

function dateText(value?: string) {
  return value ? value.slice(0, 10) : ''
}

function dateBody(value: string) {
  return `${value}T00:00:00`
}

export function CgBjQuotePage() {
  const path = '/cg-bj-quotes'
  return (
    <BjList purchase={true} template={false} infoApi={infoApi} path={path} editor={QuoteEditor} />
  )
}

function QuoteEditor({ onSaved }: { onSaved: () => void }) {
  const navigate = useNavigate()
  const location = useLocation()
  const idText = location.pathname.split('/')[2]
  const id = idText && idText !== 'new' ? Number(idText) : null
  const parentPath = '/cg-bj-quotes/' + id
  const addingItem = location.pathname === parentPath + '/items/new'
  const [optionsFailed, setOptionsFailed] = useState(false)
  const [parentFailed, setParentFailed] = useState(false)
  const [retry, setRetry] = useState(0)
  const [optionsRetry, setOptionsRetry] = useState(0)
  const [form] = Form.useForm<InfoValues>()
  const [saved, setSaved] = useState<InfoValues>()
  const savedKindId = saved?.servKindId
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const editingInfo = location.pathname === parentPath + '/edit'
  const [kinds, setKinds] = useState<Kind[]>([])
  const partners = usePartnerSearch(
    'supplier',
    Form.useWatch('supplierId', form) ?? saved?.supplierId
  )
  const [currencies, setCurrencies] = useState<Currency[]>([])
  const [templates, setTemplates] = useState<Template[]>([])
  const [types, setTypes] = useState<Serv2Type[]>([])
  const [products, setProducts] = useState<Serv3Name[]>([])
  const [fees, setFees] = useState<FeeItem[]>([])
  const [items, setItems] = useState<QuoteItem[]>([])
  const [itemEditing, setItemEditing] = useState<QuoteItem>()

  const loadItems = useCallback(async (quoteId: number) => {
    setItems(await loadAll<QuoteItem>(itemApi, { cgBjInfoId: String(quoteId) }))
  }, [])

  useEffect(() => {
    let cancelled = false
    setOptionsFailed(false)
    void Promise.all([
      loadAll<Kind>('/bzss/api/base/serv1-kind'),
      loadAll<Currency>('/base/api/base/currency'),
      loadAll<Template>('/bzss/api/finscg/bj-tpl-infos'),
      loadAll<Serv2Type>('/bzss/api/base/serv2-type'),
      loadAll<Serv3Name>('/bzss/api/base/serv3-name'),
      loadAll<FeeItem>('/bzss/api/base/fee-item')
    ])
      .then(([kindRows, currencyRows, templateRows, typeRows, productRows, feeRows]) => {
        if (cancelled) return
        setKinds(kindRows)
        setCurrencies(currencyRows)
        setTemplates(templateRows)
        setTypes(typeRows)
        setProducts(productRows)
        setFees(feeRows)
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setOptionsFailed(true)
          fail(error, '基础资料加载失败')
        }
      })
    return () => {
      cancelled = true
    }
  }, [optionsRetry])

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
    setParentFailed(false)
    setLoading(true)
    void api<Quote>(`${infoApi}/${id}`)
      .then((row) => {
        if (cancelled) return
        setSaved({
          ...row,
          quoDate: dateText(row.quoDate),
          begDate: dateText(row.begDate),
          endDate: dateText(row.endDate)
        })
        return loadItems(id)
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setParentFailed(true)
          fail(error, '加载采购报价单失败')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [form, id, loadItems, retry])

  function refreshCode(supplierId?: number, servKindId?: number) {
    if (id) return
    const supplier = supplierId ? partners.items.get(supplierId) : undefined
    const kind = kinds.find((item) => item.id === servKindId)
    const next = quoteNo(supplier?.code, kind?.code)
    const currentCode = form.getFieldValue('bjCode') as string
    const currentName = form.getFieldValue('bjName') as string
    form.setFieldsValue({
      bjCode: currentCode?.includes('xxxx') || currentCode?.includes('pppp') ? next : currentCode,
      bjName: currentName?.includes('xxxx') || currentName?.includes('pppp') ? next : currentName
    })
  }

  function bodyFrom(values: InfoValues, nextStatus?: { statusi: number; statuss: string }) {
    return {
      bjCode: values.bjCode,
      bjName: values.bjName,
      supplierId: values.supplierId,
      cgBjTplId: values.cgBjTplId,
      servKindId: values.servKindId,
      settType: values.settType,
      currency: values.currency,
      statusi: nextStatus?.statusi ?? values.statusi,
      statuss: nextStatus?.statuss ?? values.statuss,
      quoDate: dateBody(values.quoDate),
      begDate: dateBody(values.begDate),
      endDate: dateBody(values.endDate),
      remark: values.remark?.trim() || null
    }
  }

  async function saveInfo(values: InfoValues) {
    if (!values.supplierId || !values.cgBjTplId || !values.servKindId) {
      message.error('请完整填写供应商、报价模板和业务类型')
      return
    }
    setSaving(true)
    try {
      const body = bodyFrom(values)
      if (id) {
        await api(`${infoApi}/${id}`, { method: 'PUT', body: JSON.stringify(body) })
        setSaved({ ...values, remark: body.remark ?? '' })
        navigate(parentPath, { replace: true })
        onSaved()
        message.success('更新成功')
      } else {
        const created = await api<number>(infoApi, { method: 'POST', body: JSON.stringify(body) })
        onSaved()
        message.success('添加成功')
        navigate(`/cg-bj-quotes/${created}`, { replace: true })
      }
    } catch (error) {
      fail(error, '保存失败')
    } finally {
      setSaving(false)
    }
  }

  async function submitReview() {
    if (!saved || saving || saved.statusi !== 1) return
    const values = saved
    if (
      !values.bjCode?.trim() ||
      !values.bjName?.trim() ||
      !values.supplierId ||
      !values.cgBjTplId ||
      !values.servKindId ||
      !values.settType ||
      !values.currency ||
      !values.quoDate ||
      !values.begDate ||
      !values.endDate
    ) {
      message.warning('请先补全报价资料并保存，再提交审核')
      navigate(parentPath + '/edit')
      return
    }
    setSaving(true)
    try {
      await api(`${infoApi}/${id}`, {
        method: 'PUT',
        body: JSON.stringify(bodyFrom(values, { statusi: 2, statuss: '待审核' }))
      })
      setSaved({ ...values, statusi: 2, statuss: '待审核' })
      onSaved()
      message.success('提交成功')
    } catch (error) {
      fail(error, '提交审核失败')
    } finally {
      setSaving(false)
    }
  }

  async function saveItem(values: ItemValues) {
    if (saving || !id || !values.servTypeId || !values.servNameId || !values.feeItemId) return
    const body = { ...values, cgBjInfoId: id, remark: values.remark?.trim() || null }
    setSaving(true)
    try {
      if (itemEditing) {
        await api(`${itemApi}/${itemEditing.id}`, { method: 'PUT', body: JSON.stringify(body) })
      } else if (addingItem) {
        await api(itemApi, { method: 'POST', body: JSON.stringify(body) })
        navigate(parentPath, { replace: true })
      }
      setItemEditing(undefined)
      message.success('保存成功')
      await loadItems(id).catch((error) => fail(error, '明细已保存，刷新列表失败'))
    } catch (error) {
      fail(error, '保存明细失败')
    } finally {
      setSaving(false)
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

  const typeOptions = types.filter((item) => item.isActived && item.servKindId === savedKindId)
  const productOptions = products.filter(
    (item) => item.isActived && item.isBuy && item.servKindId === savedKindId
  )
  const blocked = loading || parentFailed || !savedKindId
  const openItem = () => navigate(parentPath + '/items/new')
  if (id && (addingItem || editingInfo)) {
    if (parentFailed || optionsFailed)
      return (
        <Empty description="报价资料加载失败">
          <Space>
            <Button onClick={() => navigate(parentPath, { replace: true })}>返回报价单</Button>
            <Button
              type="primary"
              onClick={() => {
                if (parentFailed) setRetry((n) => n + 1)
                if (optionsFailed) setOptionsRetry((n) => n + 1)
              }}
            >
              重新加载
            </Button>
          </Space>
        </Empty>
      )
    if (loading || !saved || (addingItem && !savedKindId)) return <Spin />
    if (addingItem)
      return (
        <BjItemCreatePage
          path={parentPath}
          purchase={true}
          template={false}
          kindName={kinds.find((k) => k.id === savedKindId)?.nameCn ?? savedKindId}
          name={saved?.bjName ?? ''}
          saving={saving}
          onFinish={saveItem}
          typeOptions={typeOptions}
          productOptions={productOptions}
          fees={fees}
        />
      )
  }
  const infoFields = (
    <>
      <Form.Item
        label="报价单号"
        name="bjCode"
        rules={[{ required: true, whitespace: true, message: '请输入报价单号' }]}
      >
        <Input maxLength={50} allowClear autoComplete="off" placeholder="请输入报价单编号" />
      </Form.Item>
      <Form.Item
        label="报价名称"
        name="bjName"
        rules={[{ required: true, whitespace: true, message: '请输入报价名称' }]}
      >
        <Input maxLength={250} allowClear placeholder="请输入报价单名称" />
      </Form.Item>
      <Form.Item
        label="供应商名称"
        name="supplierId"
        rules={[{ required: true, message: '请选择供应商' }]}
      >
        <Select
          {...partners.props}
          placeholder="请选择供应商"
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
        label="报价模板"
        name="cgBjTplId"
        rules={[{ required: true, message: '请选择报价模板' }]}
      >
        <Select
          placeholder="请选择报价模板"
          showSearch
          optionFilterProp="label"
          options={templates.map((item) => ({
            disabled: items.length > 0 && item.servKindId !== savedKindId,
            value: item.id,
            label: item.bjName || item.bjCode
          }))}
          onChange={(value) => {
            const template = templates.find((item) => item.id === value)
            if (!template) return
            form.setFieldValue('servKindId', template.servKindId)
            refreshCode(form.getFieldValue('supplierId'), template.servKindId)
          }}
        />
      </Form.Item>
      <Form.Item
        label="业务类型"
        extra={editingInfo && items.length > 0 ? '已有报价明细，业务类型不可修改' : undefined}
        name="servKindId"
        rules={[{ required: true, message: '请选择业务类型' }]}
      >
        <Select
          disabled={loading || items.length > 0}
          placeholder="请选择业务类型"
          showSearch
          optionFilterProp="label"
          options={kinds.map((item) => ({ value: item.id, label: item.nameCn }))}
          onChange={(value) => refreshCode(form.getFieldValue('supplierId'), value)}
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
        <Input.TextArea
          rows={3}
          autoSize={{ minRows: 3, maxRows: 6 }}
          maxLength={255}
          showCount
          placeholder="可选，填写适用范围或补充说明"
        />
      </Form.Item>
    </>
  )
  if (!id || editingInfo)
    return (
      <BjCreatePage<InfoValues>
        editing={editingInfo}
        title={editingInfo ? '编辑采购报价单' : '新增采购报价单'}
        path={editingInfo ? parentPath : '/cg-bj-quotes'}
        id="cg-bj-quotes-info"
        initialValues={saved}
        purchase
        form={form}
        saving={saving}
        onFinish={saveInfo}
      >
        {infoFields}
      </BjCreatePage>
    )

  const partner = saved?.supplierId ? partners.items.get(saved.supplierId) : undefined
  const templateRow = templates.find((row) => row.id === saved?.cgBjTplId)
  const facts = saved && (
    <>
      <span>
        供应商 <b>{partner?.nameCn || saved.supplierId}</b>
      </span>
      <span>
        报价模板 <b>{templateRow?.bjName || templateRow?.bjCode || saved.cgBjTplId}</b>
      </span>
      <span>
        结算{' '}
        <b>
          {settTypes.find((s) => s.value === saved.settType)?.label ?? saved.settType} ·{' '}
          {saved.currency}
        </b>
      </span>
      <span>
        报价日期 <b>{saved.quoDate}</b>
      </span>
      <span>
        有效期{' '}
        <b>
          {saved.begDate} 至 {saved.endDate}
        </b>
      </span>
    </>
  )

  return (
    <BjEditor
      title="采购报价单"
      purchase={true}
      template={false}
      saved={saved}
      kindName={kinds.find((k) => k.id === savedKindId)?.nameCn ?? savedKindId}
      extra={facts}
      review={saved?.statusi === 1 ? submitReview : undefined}
      items={items}
      products={products}
      types={types}
      fees={fees}
      loading={loading}
      saving={saving}
      loadFailed={parentFailed}
      blocked={blocked || saving}
      retry={() => setRetry((n) => n + 1)}
      back={() => navigate('/cg-bj-quotes')}
      openNewItem={openItem}
      setItemEditing={setItemEditing}
      removeItem={removeItem}
      editInfo={() => navigate(parentPath + '/edit')}
    >
      <Modal
        title="编辑报价明细"
        open={itemEditing !== undefined}
        width={720}
        centered
        okButtonProps={{ htmlType: 'submit', form: 'cg-bj-quote-item-form' }}
        confirmLoading={saving}
        onCancel={() => {
          if (!saving) setItemEditing(undefined)
        }}
        destroyOnHidden
      >
        <Form<ItemValues>
          id="cg-bj-quote-item-form"
          key={itemEditing?.id}
          initialValues={itemEditing}
          layout="horizontal"
          labelCol={{ flex: '96px' }}
          colon={false}
          onFinish={(values) => void saveItem(values)}
        >
          <div className={styles.grid}>
            <BjItemFields typeOptions={typeOptions} productOptions={productOptions} fees={fees} />
          </div>
        </Form>
      </Modal>
    </BjEditor>
  )
}
