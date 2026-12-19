import { useRef, useState } from 'react'
import { Button, Dropdown, type MenuProps } from 'antd'
import { SwapOutlined } from '@ant-design/icons'
import type { SystemLink } from '../sso'
import useLanguage from '../i18n/useLanguage'
import styles from './ThemeSwitch.module.css'

export default function SystemSwitch({ sso }: { sso: { listApps(): Promise<SystemLink[]> } }) {
  const { rtl, label } = useLanguage()
  const [apps, setApps] = useState<SystemLink[]>([])
  const [status, setStatus] = useState(label('Loading'))
  const requestId = useRef(0)

  async function load(open: boolean) {
    const id = ++requestId.current
    if (!open) return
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
          if (href) window.location.assign(href)
        }
      }))
    : [{ key: 'status', disabled: true, label: status }]

  return (
    <Dropdown
      trigger={['click']}
      placement={rtl ? 'bottomLeft' : 'bottomRight'}
      onOpenChange={(open) => void load(open)}
      menu={{ items }}
    >
      <Button
        type="text"
        icon={<SwapOutlined aria-hidden />}
        className={styles.compact ?? ''}
        aria-haspopup="menu"
        aria-label={label('SwitchApp')}
        title={label('SwitchApp')}
      >
        <span className={styles.label}>{label('SwitchApp')}</span>
      </Button>
    </Dropdown>
  )
}
