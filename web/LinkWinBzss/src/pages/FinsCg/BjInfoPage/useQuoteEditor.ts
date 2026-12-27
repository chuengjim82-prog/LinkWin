import useQuoteText from '@/i18n/useQuoteText'
import useLanguage from '@shared/i18n/useLanguage'
import type { FeeItem } from '@/components/useFeeName'
import { type Serv2Type } from '@/components/Quote/BjServiceFields'
import { loadPurchaseItems, savePurchaseItems } from '@/api/cgBj'
import {
  canUpdateQuote,
  infoApi,
  itemApi,
  quoteInput,
  quoteItemInput,
  saveQuoteItemRow,
  updateQuote
} from '@/api/cgBjQuote'
import type {
  PurchaseQuote as Quote,
  PurchaseQuoteItem as QuoteItem,
  QuoteInfoValues as InfoValues
} from '@/types/cgBjQuote'
import { useSettlementOptions } from '@/components/Quote/quoteOptions'
import useInlineEdit from '@/components/Quote/useInlineEdit'
import useFormSave from '@/components/Quote/useFormSave'
import useBjItemEditor from '@/components/Quote/useBjItemEditor'
import { type ItemValues } from '@/components/Quote/BjItemFields'
import { usePartnerSearch } from '@/components/usePartners'
import { loadAll } from '@/api/loadAll'
import { useEffect, useEffectEvent, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Form, message } from 'antd'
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

export function dateText(value?: string) {
  return value ? value.slice(0, 10) : ''
}

export function useQuoteEditor({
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
  const idText = location.pathname.split('/')[3]
  const id = idText && idText !== 'new' ? Number(idText) : null
  const parentPath = '/finscg/bj-info/' + id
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
      loadAll<Currency>('/base/api/basc/currency'),
      loadAll<Template>('/bzss/api/finscg/bj-tpl-info'),
      loadAll<Serv2Type>('/bzss/api/base/serv2-type'),
      loadAll<Serv3Name>('/bzss/api/base/serv3-name'),
      loadAll<FeeItem>('/bzss/api/finis/fee-item')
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
          return () => void navigate(`/finscg/bj-info/${created}`, { replace: true })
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
  return {
    text,
    ui,
    actionName,
    settTypes,
    navigate,
    id,
    parentPath,
    optionsFailed,
    parentFailed,
    form,
    saved,
    savedKindId,
    loading,
    saving,
    formSave,
    reviewTask,
    editingInfo,
    kinds,
    partners,
    currencies,
    templates,
    types,
    products,
    fees,
    items,
    itemEditor,
    itemEditing,
    inline,
    retryParent,
    retryOptions,
    refreshCode,
    saveInfo,
    submitReview,
    saveItem,
    removeItem,
    blocked
  }
}
