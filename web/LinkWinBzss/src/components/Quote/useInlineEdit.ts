import { getQuoteText } from '@/i18n/useQuoteText'
import { useRef, useState } from 'react'
import useLanguage from '@shared/i18n/useLanguage'
import { resolveCurrency } from './currencyCodes'
import { fieldText, readInput, type Field, type Row } from './fields'

type Activation = 'dropdown' | 'click' | 'tab' | 'shiftTab' | 'clear'
type Target<T extends Row> = { row: T; field: Field<T>; via?: Activation }
type SaveResult<T> = { updated: T; refreshed?: readonly T[] }
type Draft<T extends Row> = Target<T> & {
  offline?: boolean
  direct?: boolean
  undo?: boolean
  original: T
  input: ReturnType<typeof createInput>
  open?: boolean
  saving?: boolean
  error?: string
  keepExternalFocus?: boolean
}

// 只有正在输入的单元格和离开保护订阅输入值，逐字录入时不重绘整张明细表。
function createInput(initial: string) {
  let value = initial
  const listeners = new Set<() => void>()
  return {
    read: () => value,
    write(next: string) {
      value = next
      listeners.forEach((notify) => notify())
    },
    subscribe: (notify: () => void) => {
      listeners.add(notify)
      return () => {
        listeners.delete(notify)
      }
    }
  }
}

function changed<T extends Row>(draft?: Draft<T>) {
  return (
    !!draft &&
    (draft.row !== draft.original || draft.input.read() !== fieldText(draft.row, draft.field))
  )
}

// 失焦、回车或切格的保存完成前，用户可能已在筛选栏或菜单搜索框继续输入。
function hasExternalInputFocus() {
  const input = document.activeElement
  return (
    input instanceof HTMLElement &&
    (input.matches('input, textarea, select') || input.isContentEditable) &&
    !input.closest('[data-inline-cell]')
  )
}

function createDraft<T extends Row>({ row, field, via }: Target<T>): Draft<T> {
  return {
    original: row,
    row,
    field,
    input: createInput(fieldText(row, field)),
    via,
    open: via === 'dropdown' || (field.kind === 'select' && via === 'click')
  }
}

export function noSubscription() {
  return () => undefined
}

export type InlineEdit<T extends Row> = ReturnType<typeof useInlineEdit<T>>

export default function useInlineEdit<T extends Row>(
  save: (row: T, original: T) => Promise<SaveResult<T>>,
  onActivate?: () => void
) {
  const { ui } = useLanguage()
  const [draft, setDraft] = useState<Draft<T>>()
  // 失焦、点击、路由拦截可能发生在同一次渲染前，三者必须等待同一次提交。
  const active = useRef<Draft<T> | undefined>(undefined)
  const [batchTask, setBatchTask] = useState<Promise<boolean>>()
  const [lastChange, setLastChange] = useState<{
    original: T
    updated: T
    field: Field<T>
    undone: boolean
  }>()
  const lastSaved = useRef<T | undefined>(undefined)
  const pending = useRef<Promise<boolean> | null>(null)
  const deleting = useRef<{ id: number; cancelled: boolean } | undefined>(undefined)
  const [deletingId, setDeletingId] = useState<number>()

  function show(next?: Draft<T>) {
    active.current = next
    setDraft(next)
  }

  function discard() {
    if (!pending.current) show()
  }

  function change(input: string) {
    const edit = active.current
    if (!edit || edit.saving) return
    edit.input.write(input)
    if (edit.error) show({ ...edit, error: undefined })
  }

  function dropdown(open: boolean) {
    const edit = active.current
    if (edit && !edit.saving && (edit.field.kind === 'select' || edit.field.kind === 'currency'))
      show({ ...edit, open })
  }

  function enter(target?: Target<T>) {
    if (!target) return show()
    const { field, row, via } = target
    show(createDraft(target))
    if (via === 'click' && field.kind === 'switch') {
      choose(row, field, !row[field.key])
    } else if (via === 'clear' && field.kind === 'select' && field.optional) {
      choose(row, field, 0)
    }
  }

  function resume(
    next: Target<T> | undefined,
    { updated, refreshed }: SaveResult<T>,
    keepExternalFocus: boolean
  ) {
    if (!next) return show()
    // 筛选回读可能替换整页。目标行被移除时，包括开关在内的排队操作都应取消。
    const id = next.row.id
    const row = refreshed
      ? refreshed.find((item) => item.id === id)
      : updated.id === id
        ? updated
        : next.row
    if (!row) return show()
    // 等待期间数据已经变化，不能再次反转开关或清除新带出的子类。
    const key = next.field.key
    const immediate = next.via === 'clear' || (next.via === 'click' && next.field.kind === 'switch')
    const stale = immediate && row[key] !== next.row[key]
    if ((!immediate || stale) && keepExternalFocus) return show()
    enter({ ...next, row, via: stale ? undefined : next.via })
  }

  function commit(next?: Target<T>, retry = false): Promise<boolean> {
    if (pending.current) return pending.current
    const edit = active.current
    if (edit?.error && !retry) return Promise.resolve(false)
    if (!edit || !changed(edit)) {
      enter(next)
      return Promise.resolve(true)
    }
    const { row, field, original, input } = edit
    let updated: T
    try {
      updated = edit.direct ? row : readInput(row, field, input.read())
    } catch (error) {
      show({
        ...edit,
        error: error instanceof Error ? error.message : getQuoteText('CheckInput')
      })
      return Promise.resolve(false)
    }
    if (row === original && fieldText(updated, field) === fieldText(original, field)) {
      enter(next)
      return Promise.resolve(true)
    }
    show({ ...edit, saving: true, error: undefined, open: false })
    // 点“重试”时筛选框可能还保留着焦点。只尊重提交之后用户新选择的输入位置。
    const previous = retry ? document.activeElement : null
    const focusMoved = () => document.activeElement !== previous && hasExternalInputFocus()
    const request =
      !edit.direct && field.kind === 'currency'
        ? resolveCurrency(input.read()).then((code) =>
            save({ ...updated, [field.key]: code }, original)
          )
        : save(updated, original)
    const result = request.then(
      (saved) => {
        lastSaved.current = saved.updated
        setLastChange({ original, updated: saved.updated, field, undone: !!edit.undo })
        pending.current = null
        const removal = deleting.current
        if (removal && saved.refreshed && !saved.refreshed.some((r) => r.id === removal.id))
          removal.cancelled = true
        resume(next, saved, focusMoved())
        // 点击的目标也可能是立即提交的开关，离开操作要等到该次保存结束。
        return pending.current ?? true
      },
      (error: unknown) => {
        pending.current = null
        show({
          ...edit,
          open: false,
          offline: !navigator.onLine,
          keepExternalFocus: focusMoved(),
          error:
            error instanceof Error && !(error instanceof TypeError) && error.message.trim()
              ? error.message
              : ui('Message.SaveRetry')
        })
        return false
      }
    )
    pending.current = result
    return result
  }

  function start(row: T, field: Field<T>, via: Activation = 'click') {
    if (
      deleting.current ||
      pending.current ||
      (field.kind === 'select' && field.locked && active.current?.row.id === row.id)
    )
      return
    onActivate?.()
    void commit({ row, field, via })
  }

  function choose(row: T, field: Field<T>, value: number | string | boolean) {
    if (pending.current) return
    const original = active.current?.original.id === row.id ? active.current.original : row
    const linked =
      field.key === 'servNameId' &&
      active.current?.row.id === row.id &&
      !active.current.row[field.key]
    if (!linked && value === original[field.key]) {
      show(createDraft({ row: original, field }))
      return
    }
    const updated =
      field.kind === 'select' && field.pick && typeof value === 'number'
        ? field.pick(original, value)
        : { ...(linked ? (active.current?.row ?? original) : original), [field.key]: value }
    const product = field.kind === 'select' && field.requiredProduct
    if (product && !updated[product.key]) {
      show({
        ...createDraft({ row: updated, field: product }),
        original,
        open: true,
        error: getQuoteText('SelectService')
      })
      return
    }
    show({ ...createDraft({ row: updated, field }), original })
    void commit({ row: updated, field })
  }

  // 联动计价字段和撤销必须整行提交，保留原有阶梯或路线数据。
  function saveDirect(row: T, original: T, field: Field<T>, undo = false) {
    if (pending.current || deleting.current || changed(active.current)) return
    show({ ...createDraft({ row, field }), original, direct: true, undo })
    void commit()
  }

  function saveHere(retry = false) {
    const edit = active.current
    onActivate?.()
    if (edit) void commit(edit.direct ? undefined : { row: edit.row, field: edit.field }, retry)
  }

  function saveBatch(changes: { row: T; original: T }[], done?: (id: number) => void) {
    if (pending.current || active.current) return Promise.resolve(false)
    return trackBatch(async () => {
      for (const { row, original } of changes) {
        try {
          await save(row, original)
          setLastChange(undefined)
          done?.(row.id)
        } catch {
          return false
        }
      }
      return true
    })
  }

  function trackBatch(work: () => Promise<boolean>) {
    const task = work().finally(() => {
      pending.current = null
      setBatchTask(undefined)
    })
    pending.current = task
    setBatchTask(task)
    return task
  }

  function leave() {
    return commit()
  }

  async function deleteRow(id: number, remove: () => Promise<void>) {
    if (deleting.current) return
    const removal = { id, cancelled: false }
    deleting.current = removal
    setDeletingId(id)
    try {
      if (!(await leave()) || removal.cancelled) return
      discard()
      await remove()
    } finally {
      deleting.current = undefined
      setDeletingId(undefined)
    }
  }

  // 等待上一格失焦保存，用刚保存的行构造后续请求，避免覆盖上一格的新值。
  function runRow(row: T, action: (current: T) => void) {
    const before = lastSaved.current
    run(() => {
      const saved = lastSaved.current
      action(saved && saved !== before && saved.id === row.id ? saved : row)
    })
  }

  function run(action: () => void) {
    if (!active.current) return action()
    if (!changed(active.current)) {
      discard()
      action()
    } else {
      void leave().then((ok) => {
        if (!ok || changed(active.current)) return
        discard()
        action()
      })
    }
  }

  return {
    draft,
    lastChange,
    saveDirect,
    deletingId,
    deleteRow,
    onActivate,
    start,
    change,
    dropdown,
    choose,
    batchTask,
    saveBatch,
    trackBatch,
    saveHere,
    leave,
    run,
    runRow,
    discard,
    hasChanges: () => changed(active.current)
  }
}
