import { useRef, useState } from 'react'
import { Button, Dropdown, Tooltip, type MenuProps } from 'antd'
import { SwapOutlined } from '@ant-design/icons'
import type { SystemLink } from '../sso'
import useLanguage from '../i18n/useLanguage'
import styles from './ThemeSwitch.module.css'

export default function SystemSwitch({
  sso,
  iconOnly = false
}: {
  sso: { listApps(): Promise<SystemLink[]> }
  iconOnly?: boolean
}) {
  const { rtl, label } = useLanguage()
  const [apps, setApps] = useState<SystemLink[]>([])
  const [status, setStatus] = useState(label('Loading'))
  const [open, setOpen] = useState(false)
  const requestId = useRef(0)

  async function load(nextOpen: boolean) {
    setOpen(nextOpen)
    const id = ++requestId.current
    if (!nextOpen) return
    setApps([])
    setStatus(label('Loading'))
    try {
      const result = await sso.listApps()
      if (id !== requestId.current) return
      setApps(result)
      setStatus(label('NoApps'))
    } catch {
      if (id === requestId.current) setStatus(label('Retry'))
    }
  }

  const items: MenuProps['items'] = apps.length
    ? apps.map(({ key, name, href }) => ({
        key,
        disabled: !href,
        label: (
          <span className={styles.option}>
            {name}
            {!href && label('InvalidUrl')}
          </span>
        ),
        onClick: () => {
          if (href) window.open(href, '_blank', 'noopener,noreferrer')
        }
      }))
    : [{ key: 'status', disabled: true, label: status }]

  const title = label('SwitchApp')
  const control = (
    <Dropdown
      trigger={['click']}
      open={open}
      placement={rtl ? 'bottomLeft' : 'bottomRight'}
      onOpenChange={(nextOpen) => void load(nextOpen)}
      menu={{ items }}
    >
      <Button
        type="text"
        icon={<SwapOutlined aria-hidden />}
        className={(iconOnly ? styles.iconOnly : styles.compact) ?? ''}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={title}
        title={iconOnly ? undefined : title}
      >
        {!iconOnly && <span className={styles.label}>{title}</span>}
      </Button>
    </Dropdown>
  )
  return iconOnly ? (
    <Tooltip title={open ? '' : title} placement="bottom">
      <span className={styles.tooltipWrap}>{control}</span>
    </Tooltip>
  ) : (
    control
  )
}
