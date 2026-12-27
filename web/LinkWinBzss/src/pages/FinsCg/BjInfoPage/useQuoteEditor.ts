import type { Kind, Serv3Name, Currency, TemplateOption as Template } from '@/types/Common/Quote'
import {
  loadKinds,
  loadFees,
  loadTypes,
  loadProducts,
  loadCurrencies,
  loadTemplates
} from '@/api/Common/Quote'
import {
  loadParent,
  createParent,
  removeLine,
  canUpdateQuote,
  itemApi,
  quoteInput,
  quoteItemInput,
  saveQuoteItemRow,
  updateQuote
} from '@/api/FinsCg/BjInfo'
import useQuoteText, { getQuoteText } from '@/i18n/useQuoteText'
import useLanguage from '@shared/i18n/useLanguage'
import type { FeeItem } from '@/types/Finis/FeeItem'
import { type Serv2Type } from '@/components/Quote/BjServiceFields'
import { loadPurchaseItems, savePurchaseItems } from '@/api/FinsCg/BjItem'
import type {
  PurchaseQuote as Quote,
  PurchaseQuoteItem as QuoteItem,
  QuoteInfoValues as InfoValues
} from '@/types/FinsCg/BjInfo'
import { useSettlementOptions } from '@/components/Quote/quoteOptions'
import useInlineEdit from '@/components/Quote/useInlineEdit'
import useFormSave from '@/components/Quote/useFormSave'
import useBjItemEditor from '@/components/Quote/useBjItemEditor'
import { type ItemValues } from '@/components/Quote/BjItemFields'
import { usePartnerSearch } from '@/components/usePartners'
import { useEffect, useEffectEvent, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Form, message } from 'antd'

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
    if (id && !itemEditor.active && !editingInfo) fail(error, getQuoteText('ReferencesFailed'))
  })

  const inline = useInlineEdit<QuoteItem>(async (row, original) => {
    if (!id) throw new Error(getQuoteText('NoPurchaseQuote'))
    const updated = await saveQuoteItemRow(id, row, original)
    setItems((current) => current.map((item) => (item.id === row.id ? updated : item)))
    return { updated }
  })

  useEffect(() => {
    let cancelled = false
    void Promise.all([
      loadKinds(),
      loadCurrencies(),
      loadTemplates('finscg'),
      loadTypes(),
      loadProducts(),
      loadFees()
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
    void loadParent(id, signal)
      .then(async (row) => {
        if (signal.aborted) return
        if (row?.id !== id) throw new Error(getQuoteText('NoPurchaseQuote'))
        onLoaded(row)
        setSaved({ ...row, remark: row.remark ?? '' })
        const lines = await loadPurchaseItems(itemApi, 'cgBjInfoId', id, signal)
        if (!signal.aborted) setItems(lines)
      })
      .catch((error: unknown) => {
        if (!signal.aborted) {
          setParentFailed(true)
          fail(error, getQuoteText('ReadPurchase'))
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
      message.error(getQuoteText('PurchaseRequired'))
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
          const created = await createParent(body)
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
      message.warning(getQuoteText('SaveBeforeReview'))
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
        fail(error, getQuoteText('SubmitFailed'))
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
          message.warning(getQuoteText('RefreshLines'))
          return itemEditor.close
        }
        setItems(next)
        message.success(ui('Message.Saved'))
        return () => itemEditor.finish(keepAdding)
      },
      (error) => fail(error, getQuoteText('SaveItemFailed'))
    )
  }

  async function removeItem(row: QuoteItem) {
    if (!id || saving || reviewTask) return
    await inline.deleteRow(row.id, async () => {
      try {
        await removeLine(row.id)
        setItems((current) => current.filter((item) => item.id !== row.id))
        message.success(ui('Message.Deleted'))
      } catch (error) {
        fail(error, getQuoteText('DeleteItemFailed'))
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
