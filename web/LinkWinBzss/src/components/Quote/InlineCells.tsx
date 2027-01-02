import useQuoteText from '@/i18n/useQuoteText'
import {
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
  type KeyboardEvent,
  type ReactNode
} from 'react'
import { Button, Input, Select, Switch } from 'antd'
import type { ListColumn } from '@shared/components/DataList'
import useLanguage from '@shared/i18n/useLanguage'
import { fieldText, type Field, type Row } from './fields'
import { noSubscription, type InlineEdit } from './useInlineEdit'
import styles from './InlineCells.module.css'
import CurrencyInput from './CurrencyInput'

type CellProps<T extends Row> = {
  row: T
  field: Field<T>
  editor: InlineEdit<T>
  move: (back: boolean) => boolean
}

function EditorCell<T extends Row>({ row, field, editor, move }: CellProps<T>) {
  const label = useQuoteText()
  const box = useRef<HTMLDivElement>(null)
  const edit = editor.draft
  const current = !edit?.direct && edit?.field.key === field.key
  const value = useSyncExternalStore(current ? edit.input.subscribe : noSubscription, () =>
    current ? edit.input.read() : fieldText(row, field)
  )
  const saving = edit?.saving
  const locked = field.kind === 'select' ? field.locked : undefined
  const error = current && edit.error
  const via = edit?.via
  const keepExternalFocus = error && edit.keepExternalFocus
  const skipLocked = useEffectEvent((back: boolean) => move(back))
  useLayoutEffect(() => {
    if (!current || saving || keepExternalFocus) return
    // “有明细”的检查可能在 Tab 移动之后才返回，沿原方向跳过刚锁定的列。
    if (locked) {
      if (via === 'tab' || via === 'shiftTab') skipLocked(via === 'shiftTab')
      else {
        // 点击后才获知不可编辑，焦点仍留在这格，允许 Tab、Shift + Tab 和 Esc。
        box.current?.focus({ preventScroll: true })
        box.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
      }
      return
    }
    const input = box.current?.querySelector<HTMLElement>('input, textarea, button')
    if (!input) return
    if (input !== document.activeElement) {
      input.focus({ preventScroll: true })
      if (input instanceof HTMLInputElement && field.kind !== 'select' && field.kind !== 'date')
        input.select()
    }
    box.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [current, saving, locked, field.kind, row.id, error, via, keepExternalFocus])

  function keyDown(event: KeyboardEvent) {
    if (!current || event.nativeEvent.isComposing || event.keyCode === 229) return
    if (field.kind === 'currency' && event.key === 'ArrowDown' && !edit.open) {
      event.preventDefault()
      editor.dropdown(true)
      return
    }
    // 方向键选中候选项后，交给下拉框处理回车确认。
    if (field.kind === 'currency' && event.key === 'Enter' && event.target instanceof HTMLElement) {
      const active = event.target.getAttribute('aria-activedescendant')
      if (active && document.getElementById(active)?.getAttribute('role') === 'option') return
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      editor.discard()
    } else if (event.key === 'Tab' && move(event.shiftKey)) {
      event.preventDefault()
      event.stopPropagation()
    } else if (
      event.key === 'Enter' &&
      field.kind !== 'select' &&
      field.kind !== 'switch' &&
      !(field.kind === 'remark' && event.shiftKey)
    ) {
      event.preventDefault()
      editor.saveHere(true)
    }
  }

  const common = {
    'aria-label': field.title,
    'aria-invalid': !!error,
    disabled: !!saving || !!locked,
    tabIndex: current ? 0 : -1
  }
  function control() {
    if (field.kind === 'currency' && current)
      return (
        <CurrencyInput
          {...common}
          open={!!edit.open && !saving}
          onOpenChange={(open) => {
            if (!open) editor.dropdown(false)
          }}
          value={value}
          onChange={editor.change}
          onSelect={(code) => {
            editor.change(code)
            editor.saveHere(true)
          }}
        />
      )
    if (field.kind === 'switch')
      return (
        <Switch
          {...common}
          size="small"
          checked={!!row[field.key]}
          onChange={(value) => current && editor.choose(row, field, value)}
        />
      )
    if (field.kind === 'select') {
      const raw = row[field.key]
      const value =
        typeof raw === 'string' || typeof raw === 'number' ? raw || undefined : undefined
      // 整行展示编辑控件，远程选择器只在实际进入该格时挂载。
      const Picker = current && field.component ? field.component : Select<number | string>
      return (
        <Picker
          {...common}
          value={value}
          labelRender={({ label }) => label ?? field.display?.(row) ?? value}
          options={field.options}
          allowClear={field.optional}
          placeholder="—"
          open={current && !!edit.open && !locked && !saving}
          onOpenChange={(open) => current && editor.dropdown(open)}
          loading={field.loading}
          showSearch={{ optionFilterProp: ['label', 'searchText'] }}
          popupMatchSelectWidth={220}
          notFoundContent={
            field.loadError ? (
              <Button
                type="link"
                title={field.loadError}
                onMouseDown={(event) => event.preventDefault()}
                onClick={field.retry}
              >
                {label('Retry')}
              </Button>
            ) : field.loading ? (
              label('Loading')
            ) : (
              label('NoMatch')
            )
          }
          onChange={(next) => current && editor.choose(row, field, next ?? 0)}
        />
      )
    }
    if (field.kind === 'remark') {
      return (
        <Input.TextArea
          {...common}
          value={value}
          maxLength={field.max}
          autoSize={{ minRows: 1, maxRows: 5 }}
          onChange={(event) => current && editor.change(event.target.value)}
        />
      )
    }
    return (
      <Input
        {...common}
        value={value}
        type={field.kind === 'date' ? 'date' : 'text'}
        autoComplete="off"
        inputMode={
          field.kind === 'integer' ? 'numeric' : field.kind === 'decimal' ? 'decimal' : undefined
        }
        maxLength={field.kind === 'text' ? field.max : undefined}
        onChange={(event) => current && editor.change(event.target.value)}
      />
    )
  }

  return (
    <div
      ref={box}
      className={styles.control}
      data-inline-cell=""
      tabIndex={current && locked ? -1 : undefined}
      role={current && locked ? 'group' : undefined}
      aria-label={current && locked ? locked : undefined}
      data-kind={field.kind}
      data-current={current}
      data-error={!!error}
      title={locked || error || undefined}
      onFocus={editor.onActivate}
      onKeyDownCapture={keyDown}
      onMouseDownCapture={(event) => {
        // 保留原输入框的焦点，等点击事件拿到目标列后再保存和切换。
        if (!current) {
          event.preventDefault()
          event.stopPropagation()
        }
      }}
      onClickCapture={(event) => {
        if (current) {
          if (field.kind === 'currency' && event.target instanceof HTMLInputElement) {
            event.target.select()
            editor.dropdown(false)
          }
          return
        }
        event.preventDefault()
        event.stopPropagation()
        const clear =
          field.kind === 'select' &&
          field.optional &&
          event.target instanceof Element &&
          event.target.closest('.ant-select-clear')
        editor.start(row, field, clear ? 'clear' : 'click')
      }}
      onBlur={(event) => {
        if (
          current &&
          !saving &&
          (!locked || event.target === event.currentTarget) &&
          !event.currentTarget.contains(event.relatedTarget)
        )
          void editor.leave()
      }}
    >
      {control()}
    </div>
  )
}

function Cell<T extends Row>(props: CellProps<T>) {
  const { editor, field, row } = props
  const { ui, actionName } = useLanguage()
  if (editor.draft?.row.id === row.id) return <EditorCell {...props} row={editor.draft.row} />
  const text = field.display?.(row) ?? fieldText(row, field)
  const activate = () => editor.start(row, field)
  const busy = editor.draft?.saving || editor.deletingId != null
  if (field.kind === 'switch')
    return (
      <div className={styles.toggle} onMouseDown={(event) => event.preventDefault()}>
        <Switch
          size="small"
          aria-label={field.title}
          checked={!!row[field.key]}
          disabled={busy}
          onChange={activate}
        />
      </div>
    )
  return (
    <button
      type="button"
      className={styles.value}
      data-kind={field.kind}
      aria-label={actionName(ui('Button.Edit'), field.title)}
      title={text || field.title}
      disabled={busy}
      onMouseDown={(event) => event.preventDefault()}
      onClick={activate}
    >
      {text || '—'}
    </button>
  )
}

function Saving() {
  const text = useQuoteText()
  return (
    <span role="status" className={styles.saving}>
      {text('SavePending')}
    </span>
  )
}

export function inlineColumns<T extends Row>(
  rows: T[],
  fields: Field<T>[],
  editor: InlineEdit<T>
): ListColumn<T>[] {
  function move(row: T, index: number, back: boolean) {
    const step = back ? -1 : 1
    let next = index + step
    let record = row
    while (true) {
      if (!fields[next]) {
        record = rows[rows.findIndex((r) => r.id === record.id) + step]
        if (!record) return false
        next = back ? fields.length - 1 : 0
      }
      const field = fields[next]
      if (!field.skip?.(record) && !(field.kind === 'select' && field.locked)) {
        editor.start(record, field, back ? 'shiftTab' : 'tab')
        return true
      }
      next += step
    }
  }
  const columns: ListColumn<T>[] = fields.map((field, index) => ({
    key: field.key,
    title: field.title,
    align: field.align,
    width: field.width,
    render: (row) => (
      <Cell editor={editor} field={field} row={row} move={(back) => move(row, index, back)} />
    )
  }))
  // 使用固定 ID 列提示保存状态，避免失焦时挤动用户正在点击的行尾按钮。
  return [
    {
      key: 'id',
      title: 'ID',
      width: 64,
      render: (row) =>
        editor.draft?.saving && editor.draft.row.id === row.id ? <Saving /> : row.id
    },
    ...columns
  ]
}

export function InlineActions<T extends Row>({
  editor,
  id,
  children
}: {
  editor: InlineEdit<T>
  id: number
  children: ReactNode
}) {
  const { ui } = useLanguage()
  const draft = editor.draft?.row.id === id ? editor.draft : undefined
  if (draft?.error)
    return (
      <div className={styles.error} role="alert" onMouseDown={(event) => event.preventDefault()}>
        <span>{draft.error}</span>
        <Button size="small" type="link" onClick={() => editor.saveHere(true)}>
          {ui('Button.TryAgain')}
        </Button>
        <Button size="small" type="link" onClick={editor.discard}>
          {ui('Button.DiscardEdit')}
        </Button>
      </div>
    )
  return children
}

// 仅当桌面编辑途中缩窄窗口时承接这一格，手机正常进入仍使用原表单。
export function NarrowDraft<T extends Row>({ editor }: { editor: InlineEdit<T> }) {
  const { ui } = useLanguage()
  const text = useQuoteText()
  const draft = editor.draft
  if (!draft) return null
  return (
    <div className={styles.narrow} role="group" aria-label={text('Unsaved')}>
      <span>{draft.saving ? text('SavePending') : draft.field.title}</span>
      {!draft.direct && (
        <EditorCell row={draft.row} field={draft.field} editor={editor} move={() => false} />
      )}
      <div onMouseDown={(event) => event.preventDefault()}>
        <InlineActions editor={editor} id={draft.row.id}>
          <Button disabled={draft.saving} onClick={editor.discard}>
            {ui('Button.Cancel')}
          </Button>
          <Button type="primary" disabled={draft.saving} onClick={() => void editor.leave()}>
            {ui('Button.Save')}
          </Button>
        </InlineActions>
      </div>
    </div>
  )
}
