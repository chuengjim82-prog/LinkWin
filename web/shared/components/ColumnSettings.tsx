import { useRef, useState } from 'react'
import { Button, Checkbox, Modal, Popover, type GetRef } from 'antd'
import { SettingOutlined } from '@ant-design/icons'
import useLanguage from '../i18n/useLanguage'
import useMediaQuery from './useMediaQuery'
import styles from './ColumnSettings.module.css'

interface Props<K extends string> {
  fields: { key: K; title: string }[]
  visible: K[]
  onChange: (next: K[]) => void
  iconOnly?: boolean
  captionClass?: string | undefined
  labels?: { trigger: string; title: string; all: string }
}

/** 只管理选择面板。固定列、存储偏好和导出顺序由拥有列配置的列表控制。 */
export default function ColumnSettings<K extends string>({
  fields,
  visible,
  onChange,
  iconOnly = true,
  captionClass,
  labels
}: Props<K>) {
  const { ui, rtl } = useLanguage()
  const mobile = useMediaQuery('(max-width: 767px)')
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<GetRef<typeof Button>>(null)
  const triggerText = labels?.trigger ?? ui('Table.Columns')
  const title = labels?.title ?? ui('Table.Visible')
  const trigger = (
    <Button
      ref={triggerRef}
      type="text"
      size={iconOnly ? 'small' : 'middle'}
      aria-expanded={open}
      aria-label={triggerText}
      title={triggerText}
      className={iconOnly ? (styles.trigger ?? '') : ''}
      data-customized={visible.length < fields.length}
      icon={<SettingOutlined aria-hidden />}
      onClick={mobile ? () => setOpen(true) : undefined}
    >
      {!iconOnly && <span className={captionClass}>{triggerText}</span>}
    </Button>
  )
  const all = (
    <Button
      type="link"
      size="small"
      disabled={visible.length === fields.length}
      onClick={() => onChange(fields.map((field) => field.key))}
    >
      {labels?.all ?? ui('Table.ShowAll')}
    </Button>
  )
  const content = (
    <Checkbox.Group<K>
      className={styles.columns ?? ''}
      options={fields.map(({ key, title }) => ({
        value: key,
        label: title,
        disabled: visible.length === 1 && visible.includes(key)
      }))}
      value={visible}
      onChange={(next) => {
        if (next.length) onChange(next)
      }}
    />
  )
  if (mobile)
    return (
      <>
        {trigger}
        <Modal
          open={open}
          title={title}
          onCancel={() => setOpen(false)}
          footer={
            <div className={styles.heading}>
              {all}
              <Button type="primary" onClick={() => setOpen(false)}>
                {ui('Button.Close')}
              </Button>
            </div>
          }
        >
          {content}
        </Modal>
      </>
    )
  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      trigger="click"
      placement={rtl ? 'bottomLeft' : 'bottomRight'}
      content={
        <div
          role="group"
          aria-label={title}
          onKeyDown={(event) => {
            if (event.key !== 'Escape') return
            event.stopPropagation()
            setOpen(false)
            triggerRef.current?.focus()
          }}
        >
          <div className={styles.heading}>
            <strong>{title}</strong>
            {all}
          </div>
          {content}
        </div>
      }
    >
      {trigger}
    </Popover>
  )
}
