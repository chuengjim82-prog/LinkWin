import { useRef, useState } from 'react'
import { fieldText, readInput, type Field, type Row } from './fields'

type Activation = 'click' | 'tab' | 'shiftTab'
type Target<T extends Row> = { row: T; field: Field<T>; via?: Activation }
type SaveResult<T> = { updated: T; refreshed?: readonly T[] }
type Draft<T extends Row> = Target<T> & {
  original: T
  input: ReturnType<typeof createInput>
  open?: boolean
  saving?: boolean
  error?: string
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

function createDraft<T extends Row>({ row, field, via }: Target<T>): Draft<T> {
  return {
    original: row,
    row,
    field,
    input: createInput(fieldText(row, field)),
    via,
    open: field.kind === 'select' && via === 'click'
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
  const [draft, setDraft] = useState<Draft<T>>()
  // 失焦、点击、路由拦截可能发生在同一次渲染前，三者必须等待同一次提交。
  const active = useRef<Draft<T> | undefined>(undefined)
  const pending = useRef<Promise<boolean> | null>(null)
  const deleting = useRef(false)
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
    if (edit && !edit.saving && edit.field.kind === 'select') show({ ...edit, open })
  }

  function enter(target?: Target<T>) {
    if (!target) return show()
    const { field, row, via } = target
    show(createDraft(target))
    if (via === 'click' && field.kind === 'switch') {
      choose(row, field, !row[field.key])
    }
  }

  function resume(next: Target<T> | undefined, { updated, refreshed }: SaveResult<T>) {
    if (!next) return show()
    // 筛选回读可能替换整页。目标行被移除时，包括开关在内的排队操作都应取消。
    const id = next.row.id
    const row = refreshed
      ? refreshed.find((item) => item.id === id)
      : updated.id === id
        ? updated
        : next.row
    if (!row) return show()
    // 等待期间开关已变成用户想要的值，保留焦点但不能再次反转它。
    const key = next.field.key
    const alreadyToggled = next.field.kind === 'switch' && row[key] !== next.row[key]
    enter({ ...next, row, via: alreadyToggled ? undefined : next.via })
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
      updated = readInput(row, field, input.read())
    } catch (error) {
      show({
        ...edit,
        error: error instanceof Error ? error.message : '请检查输入'
      })
      return Promise.resolve(false)
    }
    if (row === original && fieldText(updated, field) === fieldText(original, field)) {
      enter(next)
      return Promise.resolve(true)
    }
    show({ ...edit, saving: true, error: undefined, open: false })
    const result = save(updated, original).then(
      (saved) => {
        pending.current = null
        resume(next, saved)
        // 点击的目标也可能是立即提交的开关，离开操作要等到该次保存结束。
        return pending.current ?? true
      },
      (error: unknown) => {
        pending.current = null
        show({
          ...edit,
          open: false,
          error: error instanceof Error ? error.message : '保存失败'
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

  function choose(row: T, field: Field<T>, value: number | boolean) {
    if (pending.current) return
    const original = active.current?.original.id === row.id ? active.current.original : row
    if (value === original[field.key]) {
      show(createDraft({ row: original, field }))
      return
    }
    const updated =
      field.kind === 'select' && field.pick && typeof value === 'number'
        ? field.pick(original, value)
        : { ...original, [field.key]: value }
    const unit = field.kind === 'select' && field.requiredUnit
    if (
      unit &&
      unit.kind === 'text' &&
      (!fieldText(updated, unit).trim() || fieldText(updated, unit).length > unit.max)
    ) {
      show({
        ...createDraft({ row: updated, field: unit }),
        original,
        error: '请补填单位后保存费用项目'
      })
      return
    }
    show({ ...createDraft({ row: updated, field }), original })
    void commit({ row: updated, field })
  }

  function saveHere(retry = false) {
    const edit = active.current
    if (edit) void commit({ row: edit.row, field: edit.field }, retry)
  }

  function leave() {
    return commit()
  }

  async function deleteRow(id: number, remove: () => Promise<void>) {
    if (deleting.current) return
    deleting.current = true
    try {
      if (!(await leave())) return
      discard()
      setDeletingId(id)
      await remove()
    } finally {
      deleting.current = false
      setDeletingId(undefined)
    }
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
    deletingId,
    deleteRow,
    start,
    change,
    dropdown,
    choose,
    saveHere,
    leave,
    run,
    discard,
    hasChanges: () => changed(active.current)
  }
}
