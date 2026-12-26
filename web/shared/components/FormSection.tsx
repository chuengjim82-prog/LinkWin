import { useId, useState, type ReactNode } from 'react'
import { DownOutlined, UpOutlined } from '@ant-design/icons'
import styles from './FormSection.module.css'
import useLanguage from '../i18n/useLanguage'

interface Props {
  title: string
  children: ReactNode
  summary?: ReactNode
  expandText?: string
  collapseText?: string
  defaultOpen?: boolean
  disabled?: boolean
  onOpenChange?: (open: boolean) => void
}

export default function FormSection({
  title,
  children,
  summary,
  expandText,
  collapseText,
  defaultOpen = false,
  disabled,
  onOpenChange
}: Props) {
  const id = useId()
  const { ui } = useLanguage()
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div>
      <button
        type="button"
        className={styles.toggle}
        aria-expanded={open}
        aria-controls={id}
        disabled={disabled}
        onClick={() => {
          setOpen(!open)
          onOpenChange?.(!open)
        }}
      >
        <strong>{title}</strong>
        {summary != null && (
          <span className={styles.summary} aria-live="polite">
            {summary}
          </span>
        )}
        <span className={styles.rule} />
        <span className={styles.action}>
          {open
            ? (collapseText ?? ui('Button.FoldSection'))
            : (expandText ?? ui('Button.ShowSection'))}
          {open ? <UpOutlined aria-hidden /> : <DownOutlined aria-hidden />}
        </span>
      </button>
      {/* 保持字段挂载，让收起的表单项继续参与提交。 */}
      <div id={id} hidden={!open}>
        {children}
      </div>
    </div>
  )
}
