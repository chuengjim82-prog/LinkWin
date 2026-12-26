import { useRef } from 'react'
import useLanguage from '../../i18n/useLanguage'
import { minColumnWidth, maxColumnWidth } from '../../hooks/listPreferencesStore'
import styles from './index.module.css'

type Props = {
  title: string
  width: number
  resize: (width: number | undefined, commit: boolean) => void
}
const limit = (n: number) => Math.min(maxColumnWidth, Math.max(minColumnWidth, Math.round(n)))
export default function ResizeHandle({ title, width, resize }: Props) {
  const { ui, rtl } = useLanguage()
  const drag = useRef<{
    start: number
    original: number
    pointer: number
    changed: boolean
  } | null>(null)
  const direction = rtl ? -1 : 1
  return (
    <span
      role="separator"
      aria-orientation="vertical"
      tabIndex={0}
      className={styles.grip}
      title={ui('Table.Resize')}
      aria-label={title + ' · ' + ui('Table.Resize')}
      aria-valuenow={limit(width)}
      aria-valuemin={minColumnWidth}
      aria-valuemax={maxColumnWidth}
      onKeyDown={(e) => {
        if (e.key === 'Home') resize(undefined, true)
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          const current = e.currentTarget.closest('th')?.getBoundingClientRect().width ?? width
          resize(limit(current + direction * (e.key === 'ArrowLeft' ? -10 : 10)), true)
        } else return
        e.preventDefault()
        e.stopPropagation()
      }}
      onDoubleClick={() => resize(undefined, true)}
      onPointerDown={(e) => {
        if (e.button !== 0 || !e.isPrimary) return
        e.preventDefault()
        e.currentTarget.setPointerCapture(e.pointerId)
        drag.current = {
          pointer: e.pointerId,
          start: e.clientX,
          original: e.currentTarget.closest('th')?.getBoundingClientRect().width ?? width,
          changed: false
        }
      }}
      onPointerMove={(e) => {
        const d = drag.current
        if (!d || d.pointer !== e.pointerId) return
        if (!d.changed && Math.abs(e.clientX - d.start) < 2) return
        d.changed = true
        resize(limit(d.original + direction * (e.clientX - d.start)), false)
      }}
      onPointerUp={(e) => {
        const d = drag.current
        if (d?.pointer !== e.pointerId) return
        drag.current = null
        if (d.changed) resize(limit(d.original + direction * (e.clientX - d.start)), true)
      }}
      onLostPointerCapture={() => {
        if (drag.current?.changed) resize(undefined, false)
        drag.current = null
      }}
    />
  )
}
