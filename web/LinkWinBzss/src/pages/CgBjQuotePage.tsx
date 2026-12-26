import useQuoteText from '@/i18n/useQuoteText'
import useLanguage from '@shared/i18n/useLanguage'
import BackButton from '@shared/components/BackButton'
import type { FeeItem } from '@/components/useFeeName'
import BjServiceFields, { type Serv2Type } from './BjServiceFields'
import BjInfoDrawer from './BjInfoDrawer'
import { loadPurchaseItems, savePurchaseItems } from '@/api/cgBj'
import {
  canUpdateQuote,
  canUseTemplate,
  infoApi,
  itemApi,
  quoteInput,
  quoteItemInput,
  saveQuoteItemRow,
  saveQuoteRow,
  updateQuote
} from '@/api/cgBjQuote'
import type {
  PurchaseQuote as Quote,
  PurchaseQuoteItem as QuoteItem,
  QuoteInfoValues as InfoValues
} from '@/types/cgBjQuote'
import { currencyOption, useSettlementOptions } from '@/components/cgBj/quoteOptions'
import QuoteTable from '@/components/cgBj/QuoteTable'
import ItemTable from '@/components/cgBj/ItemTable'
import OptionsRetry from '@/components/cgBj/OptionsRetry'
import SaveGuard from '@/components/cgBj/SaveGuard'
import useInlineEdit from '@/components/cgBj/useInlineEdit'
import useFormSave from '@/components/cgBj/useFormSave'
import useBjItemEditor from './useBjItemEditor'
import BjEditor from './BjEditor'
import { BjItemSheet, type ItemValues } from './BjItemFields'
import BjCreatePage from './BjCreatePage'
import BjList from './BjList'
import { usePartnerSearch } from '@/components/usePartners'
import { loadAll } from '@/api/loadAll'
import { useEffect, useEffectEvent, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Button, Empty, Form, Input, Select, Space, Spin, message } from 'antd'
import { api } from '@/api'

type Kind = { id: number; code: string; displayName: string }
type Currency = { code: string; displayName: string }
type Serv3Name = Serv2Type & { isBuy: boolean }
type Template = {
  id: number
  bjCode: string
  bjName: string
  servKindId: number
  servTypeId: number
  servNameId?: number | null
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

function quoteNo(supplierCode?: string, kindCode?: string) {
  return `BJ_${supplierCode?.trim() || 'xxxx'}_${kindCode?.trim() || 'pppp'}_${todayText().slice(2).replaceAll('-', '')}`
}

function dateText(value?: string) {
  return value ? value.slice(0, 10) : ''
}

export function CgBjQuotePage() {
  const path = '/cg-bj-quotes'
  return (
    <BjList<Quote>
      inline={{ Table: QuoteTable, save: saveQuoteRow }}
      purchase={true}
      template={false}
      infoApi={infoApi}
      path={path}
      editor={QuoteEditor}
    />
  )
}

function QuoteEditor({
  onLoaded,
  onSaved
}: {
  onLoaded: (row: Quote) => void
  onSaved: (row: { id: number; bjName: string; bjCode: string }) => void
}) {
  const text = useQuoteText()
  const { ui, actionName } = useLanguage()
  const settTypes = useSettlementOptions()
  const navigate = useNavigate()
  const location = useLocation()
  const idText = location.pathname.split('/')[2]
  const id = idText && idText !== 'new' ? Number(idText) : null
  const parentPath = '/cg-bj-quotes/' + id
  const [optionsState, setOptionsState] = useState<'loading' | 'ready' | 'failed'>('loading')
  const optionsFailed = optionsState === 'failed'
  const [parentFailed, setParentFailed] = useState(false)
  const [retry, setRetry] = useState(0)
  const [optionsRetry, setOptionsRetry] = useState(0)
  const [form] = Form.useForm<InfoValues>()
  const [saved, setSaved] = useState<InfoValues>()
  const savedKindId = saved?.servKindId
  const [loading, setLoading] = useState(!!id)
  const { saving, pending: formSave, submit } = useFormSave()
  const [reviewTask, setReviewTask] = useState<Promise<boolean>>()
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
  const reportOptionsError = useEffectEvent((error: unknown) => {
    if (id && !itemEditor.active && !editingInfo) fail(error, '基础资料加载失败')
  })

  const inline = useInlineEdit<QuoteItem>(async (row, original) => {
    if (!id) throw new Error('采购报价单不存在')
    const updated = await saveQuoteItemRow(id, row, original)
    setItems((current) => current.map((item) => (item.id === row.id ? updated : item)))
    return { updated }
  })

  useEffect(() => {
    let cancelled = false
    void Promise.all([
      loadAll<Kind>('/bzss/api/base/serv1-kind'),
      loadAll<Currency>('/base/api/basc/currencies'),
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
        setOptionsState('ready')
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setOptionsState('failed')
          reportOptionsError(error)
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
    const controller = new AbortController()
    const { signal } = controller
    void api<Quote>(`${infoApi}/${id}`, { signal })
      .then(async (row) => {
        if (signal.aborted) return
        if (row?.id !== id) throw new Error('采购报价单不存在')
        onLoaded(row)
        setSaved({ ...row, remark: row.remark ?? '' })
        const lines = await loadPurchaseItems(itemApi, 'cgBjInfoId', id, signal)
        if (!signal.aborted) setItems(lines)
      })
      .catch((error: unknown) => {
        if (!signal.aborted) {
          setParentFailed(true)
          fail(error, '加载采购报价单失败')
        }
      })
      .finally(() => {
        if (!signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [form, id, retry, onLoaded])

  function retryParent() {
    setParentFailed(false)
    setLoading(true)
    setRetry((n) => n + 1)
  }

  function retryOptions() {
    setOptionsState('loading')
    setOptionsRetry((n) => n + 1)
  }

  function refreshCode(supplierId?: number, servKindId?: number) {
    if (id) return
    const supplier = supplierId ? partners.items.get(supplierId) : undefined
    const kind = kinds.find((item) => item.id === servKindId)
    const next = quoteNo(supplier?.code, kind?.code)
    const { bjCode: currentCode, bjName: currentName } = form.getFieldsValue()
    form.setFieldsValue({
      bjCode: currentCode?.includes('xxxx') || currentCode?.includes('pppp') ? next : currentCode,
      bjName: currentName?.includes('xxxx') || currentName?.includes('pppp') ? next : currentName
    })
  }

  async function saveInfo(values: InfoValues) {
    if (saving) return
    if (!values.supplierId || !values.cgBjTplId || !values.servKindId) {
      message.error('请完整填写供应商、报价模板和业务类型')
      return
    }
    await submit(
      async () => {
        const body = quoteInput(values, saved)
        const listRow = { ...body, servTypeId: body.servTypeId ?? 0, statuss: values.statuss }
        if (id) {
          await updateQuote(id, body)
          setSaved({ ...listRow, remark: body.remark ?? '' })
          onSaved({ ...listRow, id })
          message.success(ui('Message.Updated'))
          return itemEditor.close
        } else {
          const created = await api<number>(infoApi, { method: 'POST', body: JSON.stringify(body) })
          onSaved({ ...listRow, id: created })
          message.success(ui('Message.Added'))
          return () => void navigate(`/cg-bj-quotes/${created}`, { replace: true })
        }
      },
      (error) => fail(error, ui('Message.SaveFailed'))
    )
  }

  function submitReview() {
    if (!id || !saved || saving || reviewTask || inline.deletingId != null || saved.statusi !== 1)
      return
    const values = saved
    if (!canUpdateQuote(values)) {
      message.warning('请先补全报价资料并保存，再提交审核')
      void navigate(parentPath + '/edit', { state: { quoteParent: parentPath } })
      return
    }
    // 失焦保存与送审按顺序执行。退回列表、跳转菜单和退出登录均等待整个操作。
    const task = inline
      .leave()
      .then(async (ok) => {
        if (!ok || inline.hasChanges()) return false
        inline.discard()
        const updated = { ...values, statusi: 2, statuss: '待审核' }
        await updateQuote(id, quoteInput(updated, values))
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
    const rows = values.map((line) => quoteItemInput(id, line, itemEditing))
    await submit(
      async () => {
        const next = await savePurchaseItems(itemApi, 'cgBjInfoId', id, items, itemEditing, rows)
        if (!next) {
          setParentFailed(true)
          message.warning('明细已提交，但同步失败，请重新加载单据')
          return itemEditor.close
        }
        setItems(next)
        message.success(ui('Message.Saved'))
        return () => itemEditor.finish(keepAdding)
      },
      (error) => fail(error, '保存明细失败')
    )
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
    if (parentFailed)
      return (
        <Empty description={text('LoadFailed')}>
          <Space>
            <BackButton onClick={() => void navigate(parentPath, { replace: true })}>
              {text('BackQuote')}
            </BackButton>
            <Button
              type="primary"
              onClick={() => {
                if (parentFailed) retryParent()
                if (optionsFailed) retryOptions()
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
  // 基础资料晚到或失败时，原表单继续挂载，只重新请求选项。
  const optionsNotice = optionsFailed && <OptionsRetry onRetry={retryOptions} />
  const infoFields = (
    <>
      {optionsNotice}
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
        label={text('SupplierName')}
        name="supplierId"
        rules={[{ required: true, message: ui('Form.SelectNamed', { name: text('Supplier') }) }]}
      >
        <Select<number>
          {...partners.props}
          placeholder={ui('Form.SelectNamed', { name: text('Supplier') })}
          onChange={(value) => refreshCode(value, form.getFieldsValue().servKindId)}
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
        name="cgBjTplId"
        rules={[{ required: true, message: ui('Form.SelectNamed', { name: text('Template') }) }]}
      >
        <Select
          placeholder={ui('Form.SelectNamed', { name: text('Template') })}
          showSearch
          optionFilterProp="label"
          options={templates.map((item) => ({
            disabled: !canUseTemplate(item, items.length > 0 ? savedKindId : undefined),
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
            refreshCode(form.getFieldsValue().supplierId, template.servKindId)
          }}
        />
      </Form.Item>
      <BjServiceFields
        products={products.filter((p) => p.isBuy)}
        kinds={kinds}
        types={types}
        loading={loading}
        locked={items.length > 0}
        onKindChange={(value) => refreshCode(form.getFieldsValue().supplierId, value)}
      />
      <Form.Item
        label={text('Currency')}
        name="currency"
        rules={[{ required: true, message: ui('Form.SelectNamed', { name: text('Currency') }) }]}
      >
        <Select
          placeholder={ui('Form.SelectNamed', { name: text('Currency') })}
          options={currencies.map(currencyOption)}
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
      <>
        <SaveGuard editor={inline} form={formSave} />
        <BjCreatePage<InfoValues>
          twoColumn
          title={actionName(ui('Button.Create'), text('PurchaseQuote'))}
          path="/cg-bj-quotes"
          id="cg-bj-quotes-info"
          initialValues={saved}
          form={form}
          saving={saving}
          onFinish={(values) => void saveInfo(values)}
        >
          {infoFields}
        </BjCreatePage>
      </>
    )

  const partner = saved?.supplierId ? partners.items.get(saved.supplierId) : undefined
  const templateRow = templates.find((row) => row.id === saved?.cgBjTplId)
  const facts = saved && (
    <>
      <span>
        {text('Supplier')} <b>{partner?.nameCn || saved.supplierId}</b>
      </span>
      <span>
        {text('Template')} <b>{templateRow?.bjName || templateRow?.bjCode || saved.cgBjTplId}</b>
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
          <bdi dir="ltr">{dateText(saved.quoDate)}</bdi>
        </b>
      </span>
      <span>
        {text('Validity')}{' '}
        <b>
          <bdi dir="ltr">{dateText(saved.begDate)}</bdi> {text('Range')}{' '}
          <bdi dir="ltr">{dateText(saved.endDate)}</bdi>
        </b>
      </span>
    </>
  )

  return (
    <BjEditor
      title={text('PurchaseQuote')}
      purchase={true}
      template={false}
      saved={saved}
      kindName={kinds.find((k) => k.id === savedKindId)?.displayName ?? savedKindId}
      extra={facts}
      review={saved?.statusi === 1 ? submitReview : undefined}
      reviewing={!!reviewTask}
      guard={<SaveGuard editor={inline} form={formSave} pending={reviewTask} />}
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
            purchase: true,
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
      retry={retryParent}
      back={() => void navigate('/cg-bj-quotes')}
      openNewItem={itemEditor.add}
      setItemEditing={itemEditor.edit}
      removeItem={removeItem}
      editInfo={() => void navigate(parentPath + '/edit', { state: { quoteParent: parentPath } })}
    >
      {editingInfo ? (
        <BjInfoDrawer<InfoValues>
          twoColumn
          title={actionName(ui('Button.Edit'), text('PurchaseQuote'))}
          onCancel={itemEditor.close}
          saving={saving}
          id="cg-bj-quotes-info"
          form={form}
          initialValues={
            saved && {
              ...saved,
              quoDate: dateText(saved.quoDate),
              begDate: dateText(saved.begDate),
              endDate: dateText(saved.endDate)
            }
          }
          onFinish={(values) => void saveInfo(values)}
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
            optionsNotice={optionsNotice}
            productId={saved?.servNameId ?? 0}
            fees={fees}
          />
        )
      )}
    </BjEditor>
  )
}
