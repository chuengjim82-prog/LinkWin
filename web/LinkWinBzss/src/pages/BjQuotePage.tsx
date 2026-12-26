import useQuoteText from '@/i18n/useQuoteText'
import { useSettlementOptions } from '@/components/cgBj/quoteOptions'
import useLanguage from '@shared/i18n/useLanguage'
import BackButton from '@shared/components/BackButton'
import type { FeeItem } from '@/components/useFeeName'
import BjServiceFields, { type Serv2Type } from './BjServiceFields'
import BjInfoDrawer from './BjInfoDrawer'
import { saveBjItems } from '@/api/bjItems'
import { checkItem, itemInput } from '@/api/cgBj'
import ItemTable from '@/components/cgBj/ItemTable'
import SaveGuard from '@/components/cgBj/SaveGuard'
import useInlineEdit from '@/components/cgBj/useInlineEdit'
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

type Kind = { id: number; code: string; displayName: string }
type Currency = { code: string; displayName: string }
type Serv3Name = Serv2Type & { isSale: boolean }
type Template = {
  id: number
  bjCode: string
  bjName: string
  servKindId: number
  servTypeId: number
  servNameId?: number | null
}
type Quote = {
  id: number
  statusi: number
  statuss: string
  bjCode: string
  bjName: string
  xsBjTplId: number
  customerId: number
  servKindId: number
  servTypeId: number
  servNameId?: number | null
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
  feeItemId: number
  isPayOn: boolean
  begQty: number
  endQty: number
  price: number
  currency: string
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
  servTypeId?: number
  servNameId?: number | null
  settType: string
  currency: string
  quoDate: string
  begDate: string
  endDate: string
  statusi: number
  statuss: string
  remark?: string
}
const infoApi = '/bzss/api/finsxs/bj-infos'
const itemApi = '/bzss/api/finsxs/bj-items'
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
  const path = '/bj-quotes'
  return (
    <BjList purchase={false} template={false} infoApi={infoApi} path={path} editor={QuoteEditor} />
  )
}

function QuoteEditor({
  onSaved
}: {
  onSaved: (row: { id: number; bjName: string; bjCode: string }) => void
}) {
  const text = useQuoteText()
  const { ui, actionName } = useLanguage()
  const settTypes = useSettlementOptions()
  const navigate = useNavigate()
  const location = useLocation()
  const idText = location.pathname.split('/')[2]
  const id = idText && idText !== 'new' ? Number(idText) : null
  const parentPath = '/bj-quotes/' + id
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
    'customer',
    Form.useWatch('customerId', form) ?? saved?.customerId
  )
  const [currencies, setCurrencies] = useState<Currency[]>([])
  const [templates, setTemplates] = useState<Template[]>([])
  const [types, setTypes] = useState<Serv2Type[]>([])
  const [products, setProducts] = useState<Serv3Name[]>([])
  const [fees, setFees] = useState<FeeItem[]>([])
  const [items, setItems] = useState<QuoteItem[]>([])
  const itemEditor = useBjItemEditor(parentPath, items)
  const itemEditing = itemEditor.row
  const [reviewTask, setReviewTask] = useState<Promise<boolean>>()
  const inline = useInlineEdit<QuoteItem>(async (row, original) => {
    if (!id) throw new Error('销售报价单不存在')
    checkItem(id, row.xsBjInfoId, row)
    const [updated] = await saveBjItems<QuoteItem>(itemApi, row, [
      { xsBjInfoId: id, ...itemInput(row, original) }
    ])
    setItems((current) => current.map((item) => (item.id === row.id ? updated : item)))
    return { updated }
  })

  const loadItems = useCallback(async (quoteId: number) => {
    setItems(await loadAll<QuoteItem>(itemApi, { xsBjInfoId: String(quoteId) }))
  }, [])

  useEffect(() => {
    let cancelled = false
    setOptionsFailed(false)
    void Promise.all([
      loadAll<Kind>('/bzss/api/base/serv1-kind'),
      loadAll<Currency>('/base/api/basc/currencies'),
      loadAll<Template>('/bzss/api/finsxs/bj-tpl-infos'),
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
          fail(error, '加载报价单失败')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [form, id, loadItems, retry])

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

  function bodyFrom(values: InfoValues, nextStatus?: number) {
    return {
      bjCode: values.bjCode,
      bjName: values.bjName,
      customerId: values.customerId,
      xsBjTplId: values.xsBjTplId,
      servKindId: values.servKindId,
      servTypeId: values.servTypeId,
      servNameId: values.servNameId,
      settType: values.settType,
      currency: values.currency,
      statusi: nextStatus ?? values.statusi,
      quoDate: dateBody(values.quoDate),
      begDate: dateBody(values.begDate),
      endDate: dateBody(values.endDate),
      remark: values.remark?.trim() || null
    }
  }

  async function saveInfo(values: InfoValues) {
    if (!values.customerId || !values.xsBjTplId || !values.servKindId) {
      message.error('请完整填写客户、报价模板和业务类型')
      return
    }
    setSaving(true)
    try {
      const body = bodyFrom(values)
      const listRow = { ...body, statuss: values.statuss }
      if (id) {
        await api(`${infoApi}/${id}`, { method: 'PUT', body: JSON.stringify(body) })
        setSaved({ ...values, servTypeId: values.servTypeId ?? 0, remark: body.remark ?? '' })
        itemEditor.close()
        onSaved({ ...listRow, id })
        message.success(ui('Message.Updated'))
      } else {
        const created = await api<number>(infoApi, { method: 'POST', body: JSON.stringify(body) })
        onSaved({ ...listRow, id: created })
        message.success(ui('Message.Added'))
        navigate(`/bj-quotes/${created}`, { replace: true })
      }
    } catch (error) {
      fail(error, ui('Message.SaveFailed'))
    } finally {
      setSaving(false)
    }
  }

  function submitReview() {
    if (!id || !saved || saving || reviewTask || inline.deletingId != null || saved.statusi !== 1)
      return
    const values = saved
    if (
      !values.bjCode?.trim() ||
      !values.bjName?.trim() ||
      !values.customerId ||
      !values.xsBjTplId ||
      !values.servKindId ||
      !values.servNameId ||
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
    const task = inline
      .leave()
      .then(async (ok) => {
        if (!ok || inline.hasChanges()) return false
        inline.discard()
        await api(`${infoApi}/${id}`, {
          method: 'PUT',
          body: JSON.stringify(bodyFrom(values, 2))
        })
        const updated = { ...values, statusi: 2, statuss: '待审核' }
        setSaved(updated)
        onSaved({ ...updated, id })
        message.success(ui('Message.Submitted'))
        return true
      })
      .catch((error: unknown) => {
        fail(error, '提交审核失败')
        return false
      })
      .finally(() => setReviewTask(undefined))
    setReviewTask(task)
  }

  async function saveItem(values: ItemValues[], keepAdding: boolean) {
    if (saving || !id || !values.length) return
    const rows = values.map((line) => ({
      ...line,
      xsBjInfoId: id,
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
    if (!id || saving || reviewTask) return
    await inline.deleteRow(row.id, async () => {
      try {
        await api(`${itemApi}/${row.id}`, { method: 'DELETE' })
        setItems((current) => current.filter((item) => item.id !== row.id))
        message.success(ui('Message.Deleted'))
      } catch (error) {
        fail(error, '删除明细失败')
      }
    })
  }

  const blocked = loading || parentFailed || !savedKindId
  if (id && (itemEditor.active || editingInfo)) {
    if (parentFailed || optionsFailed)
      return (
        <Empty description={text('LoadFailed')}>
          <Space>
            <BackButton onClick={() => navigate(parentPath, { replace: true })}>
              {text('BackQuote')}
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
        <Empty description={text('Missing')}>
          <BackButton onClick={itemEditor.close}>{ui('Button.Back')}</BackButton>
        </Empty>
      )
  }
  const infoFields = (
    <>
      <Form.Item
        label={text('QuoteCode')}
        name="bjCode"
        rules={[
          {
            required: true,
            whitespace: true,
            message: ui('Form.Enter', { name: text('QuoteCode') })
          }
        ]}
      >
        <Input
          maxLength={50}
          allowClear
          autoComplete="off"
          placeholder={ui('Form.Enter', { name: text('QuoteCode') })}
        />
      </Form.Item>
      <Form.Item
        label={text('QuoteName')}
        name="bjName"
        rules={[
          {
            required: true,
            whitespace: true,
            message: ui('Form.Enter', { name: text('QuoteName') })
          }
        ]}
      >
        <Input
          maxLength={250}
          allowClear
          placeholder={ui('Form.Enter', { name: text('QuoteName') })}
        />
      </Form.Item>
      <Form.Item
        label={text('CustomerName')}
        name="customerId"
        rules={[{ required: true, message: ui('Form.SelectNamed', { name: text('Customer') }) }]}
      >
        <Select
          {...partners.props}
          placeholder={ui('Form.SelectNamed', { name: text('Customer') })}
          onChange={(value) => refreshCode(value, form.getFieldValue('servKindId'))}
        />
      </Form.Item>
      <Form.Item
        label={text('Settlement')}
        name="settType"
        rules={[{ required: true, message: ui('Form.SelectNamed', { name: text('Settlement') }) }]}
      >
        <Select
          placeholder={ui('Form.SelectNamed', { name: text('Settlement') })}
          options={settTypes}
        />
      </Form.Item>
      <Form.Item
        label={text('Template')}
        name="xsBjTplId"
        rules={[{ required: true, message: ui('Form.SelectNamed', { name: text('Template') }) }]}
      >
        <Select
          placeholder={ui('Form.SelectNamed', { name: text('Template') })}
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
              servTypeId: template.servTypeId || undefined,
              servNameId: template.servNameId || null
            })
            refreshCode(form.getFieldValue('customerId'), template.servKindId)
          }}
        />
      </Form.Item>
      <BjServiceFields
        products={products.filter((p) => p.isSale)}
        kinds={kinds}
        types={types}
        loading={loading}
        locked={items.length > 0}
        onKindChange={(value) => refreshCode(form.getFieldValue('customerId'), value)}
      />
      <Form.Item
        label={text('Currency')}
        name="currency"
        rules={[{ required: true, message: ui('Form.SelectNamed', { name: text('Currency') }) }]}
      >
        <Select
          placeholder={ui('Form.SelectNamed', { name: text('Currency') })}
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
        label={text('QuoteDate')}
        name="quoDate"
        rules={[{ required: true, message: ui('Form.SelectNamed', { name: text('QuoteDate') }) }]}
      >
        <Input type="date" />
      </Form.Item>
      <Form.Item
        label={ui('Form.StartDate')}
        name="begDate"
        rules={[
          { required: true, message: ui('Form.SelectNamed', { name: ui('Form.StartDate') }) }
        ]}
      >
        <Input type="date" />
      </Form.Item>
      <Form.Item
        label={ui('Form.EndDate')}
        name="endDate"
        rules={[{ required: true, message: ui('Form.SelectNamed', { name: ui('Form.EndDate') }) }]}
      >
        <Input type="date" />
      </Form.Item>
      <Form.Item label={text('Remark')} name="remark">
        <Input.TextArea
          rows={3}
          autoSize={{ minRows: 3, maxRows: 6 }}
          maxLength={255}
          showCount
          placeholder={text('Notes')}
        />
      </Form.Item>
    </>
  )
  if (!id)
    return (
      <BjCreatePage<InfoValues>
        twoColumn
        title={actionName(ui('Button.Create'), text('SalesQuote'))}
        path="/bj-quotes"
        id="bj-quotes-info"
        initialValues={saved}
        form={form}
        saving={saving}
        onFinish={saveInfo}
      >
        {infoFields}
      </BjCreatePage>
    )

  const partner = saved?.customerId ? partners.items.get(saved.customerId) : undefined
  const templateRow = templates.find((row) => row.id === saved?.xsBjTplId)
  const facts = saved && (
    <>
      <span>
        {text('Customer')} <b>{partner?.nameCn || saved.customerId}</b>
      </span>
      <span>
        {text('Template')} <b>{templateRow?.bjName || templateRow?.bjCode || saved.xsBjTplId}</b>
      </span>
      <span>
        {text('Billing')}{' '}
        <b>
          {settTypes.find((s) => s.value === saved.settType)?.label ?? saved.settType} ·{' '}
          {saved.currency}
        </b>
      </span>
      <span>
        {text('QuoteDate')}{' '}
        <b>
          <bdi dir="ltr">{saved.quoDate}</bdi>
        </b>
      </span>
      <span>
        {text('Validity')}{' '}
        <b>
          <bdi dir="ltr">{saved.begDate}</bdi> {text('Range')} <bdi dir="ltr">{saved.endDate}</bdi>
        </b>
      </span>
    </>
  )

  return (
    <BjEditor
      title={text('SalesQuote')}
      purchase={false}
      template={false}
      saved={saved}
      kindName={kinds.find((k) => k.id === savedKindId)?.displayName ?? savedKindId}
      extra={facts}
      review={saved?.statusi === 1 ? submitReview : undefined}
      reviewing={!!reviewTask}
      guard={<SaveGuard editor={inline} pending={reviewTask} />}
      switchView={inline.run}
      itemTable={
        <ItemTable
          key={[saved?.servTypeId, saved?.servNameId].join('-')}
          blocked={blocked || saving || !!reviewTask}
          rows={items}
          scope={{
            productId: saved?.servNameId ?? 0,
            kindId: savedKindId ?? 0,
            typeId: saved?.servTypeId ?? 0,
            purchase: false,
            fees
          }}
          editor={inline}
          edit={itemEditor.edit}
          remove={removeItem}
        />
      }
      items={items}
      products={products}
      types={types}
      fees={fees}
      loading={loading}
      saving={saving || !!reviewTask || inline.deletingId != null}
      loadFailed={parentFailed}
      blocked={blocked || saving || !!reviewTask || inline.deletingId != null}
      retry={() => setRetry((n) => n + 1)}
      back={() => navigate('/bj-quotes')}
      openNewItem={itemEditor.add}
      setItemEditing={itemEditor.edit}
      removeItem={removeItem}
      editInfo={() => navigate(parentPath + '/edit', { state: { quoteParent: parentPath } })}
    >
      {editingInfo ? (
        <BjInfoDrawer<InfoValues>
          twoColumn
          title={actionName(ui('Button.Edit'), text('SalesQuote'))}
          onCancel={itemEditor.close}
          saving={saving}
          id="bj-quotes-info"
          form={form}
          initialValues={saved}
          onFinish={saveInfo}
        >
          {infoFields}
        </BjInfoDrawer>
      ) : (
        itemEditor.active && (
          <BjItemSheet
            purchase={false}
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
            productId={saved?.servNameId ?? 0}
            fees={fees}
          />
        )
      )}
    </BjEditor>
  )
}
