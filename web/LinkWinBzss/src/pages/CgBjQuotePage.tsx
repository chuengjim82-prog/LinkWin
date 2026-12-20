import useLanguage from '@shared/i18n/useLanguage'
import BackButton from '@shared/components/BackButton'
import type { FeeItem } from '@/components/useFeeName'
import BjServiceFields, { type Serv2Type } from './BjServiceFields'
import BjInfoDrawer from './BjInfoDrawer'
import { saveBjItems } from '@/api/bjItems'
import useBjItemEditor from './useBjItemEditor'
import BjEditor from './BjEditor'
import { BjItemSheet, type ItemValues } from './BjItemFields'
import BjCreatePage from './BjCreatePage'
import BjList from './BjList'
import { usePartnerSearch } from '@/components/usePartners'
import { loadAll } from '@/api/loadAll'
import { useCallback, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Button, Empty, Form, Input, Select, Space, Spin, message } from 'antd'
import { api } from '@/api'
import styles from './BjTemplatePage.module.css'

type Kind = { id: number; code: string; displayName: string }
type Currency = { code: string; displayName: string }
type Serv3Name = Serv2Type & { isBuy: boolean }
type Template = {
  id: number
  bjCode: string
  bjName: string
  servKindId: number
  servTypeId: number
}
type Quote = {
  id: number
  statusi: number
  statuss: string
  bjCode: string
  bjName: string
  cgBjTplId: number
  supplierId: number
  servKindId: number
  servTypeId: number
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
  servTypeId?: number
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

function QuoteEditor({
  onSaved
}: {
  onSaved: (row: { id: number; bjName: string; bjCode: string }) => void
}) {
  const { ui } = useLanguage()
  const navigate = useNavigate()
  const location = useLocation()
  const idText = location.pathname.split('/')[2]
  const id = idText && idText !== 'new' ? Number(idText) : null
  const parentPath = '/cg-bj-quotes/' + id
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
  const itemEditor = useBjItemEditor(parentPath, items)
  const itemEditing = itemEditor.row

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
      servTypeId: values.servTypeId,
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
        setSaved({ ...values, servTypeId: values.servTypeId ?? 0, remark: body.remark ?? '' })
        itemEditor.close()
        onSaved({ ...body, id })
        message.success(ui('Message.Updated'))
      } else {
        const created = await api<number>(infoApi, { method: 'POST', body: JSON.stringify(body) })
        onSaved({ ...body, id: created })
        message.success(ui('Message.Added'))
        navigate(`/cg-bj-quotes/${created}`, { replace: true })
      }
    } catch (error) {
      fail(error, ui('Message.SaveFailed'))
    } finally {
      setSaving(false)
    }
  }

  async function submitReview() {
    if (!id || !saved || saving || saved.statusi !== 1) return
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
      navigate(parentPath + '/edit', { state: { quoteParent: parentPath } })
      return
    }
    setSaving(true)
    try {
      await api(`${infoApi}/${id}`, {
        method: 'PUT',
        body: JSON.stringify(bodyFrom(values, { statusi: 2, statuss: '待审核' }))
      })
      const updated = { ...values, statusi: 2, statuss: '待审核' }
      setSaved(updated)
      onSaved({ ...updated, id })
      message.success(ui('Message.Submitted'))
    } catch (error) {
      fail(error, '提交审核失败')
    } finally {
      setSaving(false)
    }
  }

  async function saveItem(values: ItemValues[], keepAdding: boolean) {
    if (saving || !id || !values.length) return
    const rows = values.map((line) => ({
      ...line,
      cgBjInfoId: id,
      remark: line.remark?.trim() || undefined
    }))
    setSaving(true)
    try {
      const savedRows = await saveBjItems<QuoteItem>(itemApi, itemEditing, rows)
      setItems((current) =>
        itemEditing
          ? current.map((item) => (item.id === itemEditing.id ? savedRows[0] : item))
          : [...savedRows, ...current]
      )
      itemEditor.finish(keepAdding)
      message.success(ui('Message.Saved'))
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
      message.success(ui('Message.Deleted'))
      await loadItems(id)
    } catch (error) {
      fail(error, '删除明细失败')
    }
  }

  const productOptions = products.filter(
    (item) => item.isActived && item.isBuy && item.servKindId === savedKindId
  )
  const blocked = loading || parentFailed || !savedKindId
  if (id && (itemEditor.active || editingInfo)) {
    if (parentFailed || optionsFailed)
      return (
        <Empty description="报价资料加载失败">
          <Space>
            <BackButton onClick={() => navigate(parentPath, { replace: true })}>
              返回报价单
            </BackButton>
            <Button
              type="primary"
              onClick={() => {
                if (parentFailed) setRetry((n) => n + 1)
                if (optionsFailed) setOptionsRetry((n) => n + 1)
              }}
            >
              {ui('Button.Reload')}
            </Button>
          </Space>
        </Empty>
      )
    if (loading || !saved || (itemEditor.active && !savedKindId)) return <Spin />
    if (itemEditor.missing)
      return (
        <Empty description="该报价明细已不存在">
          <BackButton onClick={itemEditor.close}>{ui('Button.Back')}</BackButton>
        </Empty>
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
            form.setFieldsValue({
              servKindId: template.servKindId,
              servTypeId: template.servTypeId || undefined
            })
            refreshCode(form.getFieldValue('supplierId'), template.servKindId)
          }}
        />
      </Form.Item>
      <BjServiceFields
        kinds={kinds}
        types={types}
        loading={loading}
        locked={items.length > 0}
        onKindChange={(value) => refreshCode(form.getFieldValue('supplierId'), value)}
      />
      <Form.Item
        label="结算币种"
        name="currency"
        rules={[{ required: true, message: '请选择结算币种' }]}
      >
        <Select
          placeholder="请选择结算币种"
          options={currencies.map((item) => ({
            value: item.code,
            label: item.displayName ? `${item.code} - ${item.displayName}` : item.code
          }))}
        />
      </Form.Item>
      <Form.Item label={ui('Form.Status')} name="statuss">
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
        label={ui('Form.StartDate')}
        name="begDate"
        rules={[{ required: true, message: '请选择开始日期' }]}
      >
        <Input type="date" />
      </Form.Item>
      <Form.Item
        label={ui('Form.EndDate')}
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
  if (!id)
    return (
      <BjCreatePage<InfoValues>
        title="新增采购报价单"
        path="/cg-bj-quotes"
        id="cg-bj-quotes-info"
        initialValues={saved}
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
      kindName={kinds.find((k) => k.id === savedKindId)?.displayName ?? savedKindId}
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
      openNewItem={itemEditor.add}
      setItemEditing={itemEditor.edit}
      removeItem={removeItem}
      editInfo={() => navigate(parentPath + '/edit', { state: { quoteParent: parentPath } })}
    >
      {editingInfo ? (
        <BjInfoDrawer<InfoValues>
          title="编辑采购报价单"
          onCancel={itemEditor.close}
          saving={saving}
          id="cg-bj-quotes-info"
          form={form}
          initialValues={saved}
          onFinish={saveInfo}
        >
          {infoFields}
        </BjInfoDrawer>
      ) : (
        itemEditor.active && (
          <BjItemSheet
            purchase={true}
            kindId={savedKindId ?? 0}
            typeId={saved?.servTypeId ?? 0}
            key={itemEditing?.id ? 'edit-' + itemEditing.id : 'new-' + itemEditor.session}
            continuing={!itemEditing && itemEditor.session > 0}
            row={itemEditing}
            back={itemEditor.close}
            kindName={kinds.find((k) => k.id === savedKindId)?.displayName ?? savedKindId}
            name={saved?.bjName ?? ''}
            saving={saving}
            onFinish={saveItem}
            productOptions={productOptions}
            fees={fees}
          />
        )
      )}
    </BjEditor>
  )
}
