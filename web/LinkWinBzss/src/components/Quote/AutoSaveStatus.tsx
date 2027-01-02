import { useEffect, useEffectEvent, useSyncExternalStore } from 'react'
import { Button } from 'antd'
import { UndoOutlined, CheckOutlined } from '@ant-design/icons'
import useQuoteText from '@/i18n/useQuoteText'
import type { Row } from './fields'
import { noSubscription, type InlineEdit } from './useInlineEdit'
import styles from './InlineCells.module.css'

function subscribeNetwork(update: () => void) {
  window.addEventListener('online', update)
  window.addEventListener('offline', update)
  return () => {
    window.removeEventListener('online', update)
    window.removeEventListener('offline', update)
  }
}

export default function AutoSaveStatus<T extends Row>({
  editor,
  rows,
  blocked
}: {
  editor: InlineEdit<T>
  rows: T[]
  blocked: boolean
}) {
  const text = useQuoteText()
  const online = useSyncExternalStore(subscribeNetwork, () => navigator.onLine)
  const { draft, lastChange } = editor
  const dirty = useSyncExternalStore(draft?.input.subscribe ?? noSubscription, editor.hasChanges)
  const saved = lastChange && rows.includes(lastChange.updated) ? lastChange : undefined
  // 后端禁止将已填写的币种清空。
  const reversible =
    saved && !saved.undone && (saved.field.kind !== 'currency' || !!saved.original[saved.field.key])
  const disabled =
    blocked ||
    dirty ||
    !!editor.batchTask ||
    editor.deletingId != null ||
    !online ||
    !!draft?.saving
  function undo() {
    if (saved && reversible && !disabled)
      editor.saveDirect(saved.original, saved.updated, saved.field, true)
  }
  useEffect(() => {
    if (!reversible || disabled) return
    function keydown(e: KeyboardEvent) {
      if (
        e.defaultPrevented ||
        e.repeat ||
        e.shiftKey ||
        e.altKey ||
        !(e.ctrlKey || e.metaKey) ||
        e.key.toLowerCase() !== 'z'
      )
        return
      if (
        document.querySelector(
          '[role="dialog"]:not([aria-hidden="true"]), [aria-expanded="true"][role="combobox"]'
        )
      )
        return
      if (
        e.target instanceof HTMLElement &&
        e.target.closest('input:not([readonly]),textarea,select,[contenteditable=true]')
      )
        return
      e.preventDefault()
      undo()
    }
    window.addEventListener('keydown', keydown)
    return () => window.removeEventListener('keydown', keydown)
  })
  const retryOffline = useEffectEvent(() => editor.saveHere(true))
  useEffect(() => {
    if (online && draft?.offline && draft.error && !blocked) retryOffline()
  }, [online, draft, blocked])
  return (
    <div className={styles.autoStatus}>
      <span role="status" aria-live="polite">
        {!online ? (
          <span className={styles.offline}>{text('AutoOffline')}</span>
        ) : draft?.saving ? (
          <span className={styles.savingText}>{text('AutoSaving')}</span>
        ) : draft?.error ? (
          <Button
            type="link"
            size="small"
            danger
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => editor.saveHere(true)}
          >
            {text('AutoRetry')}
          </Button>
        ) : dirty ? (
          text('AutoDirty')
        ) : saved ? (
          <span className={styles.successText}>
            <CheckOutlined /> {text(saved.undone ? 'AutoUndone' : 'AutoSaved')}
          </span>
        ) : null}
      </span>
      <Button
        type="text"
        size="small"
        aria-label={text('AutoUndo')}
        title={text('AutoUndo') + ' (Ctrl+Z)'}
        icon={<UndoOutlined />}
        disabled={!reversible || disabled}
        onClick={undo}
      >
        {text('AutoUndo')}
      </Button>
    </div>
  )
}
