import { useRef, useState } from 'react'
import { Button, Dropdown, type MenuProps } from 'antd'
import { SwapOutlined } from '@ant-design/icons'
import type { SystemLink } from '../sso'
import styles from './ThemeSwitch.module.css'

export default function SystemSwitch({ sso }: { sso: { listApps(): Promise<SystemLink[]> } }) {
  const [apps, setApps] = useState<SystemLink[]>([])
  const [status, setStatus] = useState('正在加载应用…')
  const requestId = useRef(0)

  async function load(open: boolean) {
    const id = ++requestId.current
    if (!open) return
    setApps([])
    setStatus('正在加载应用…')
    try {
      const result = await sso.listApps()
      if (id !== requestId.current) return
      setApps(result)
      setStatus('暂无其他可切换的系统')
    } catch {
      if (id === requestId.current) setStatus('加载失败，请重新展开')
    }
  }

  const items: MenuProps['items'] = apps.length
    ? apps.map(({ key, name, href }) => ({
        key,
        disabled: !href,
        label: (
          <span className={styles.option}>
            {name}
            {!href && '（网址未配置或无效）'}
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
      placement="bottomRight"
      onOpenChange={(open) => void load(open)}
      menu={{ items }}
    >
      <Button
        type="text"
        icon={<SwapOutlined aria-hidden />}
        className={styles.compact ?? ''}
        aria-haspopup="menu"
        aria-label="切换系统"
        title="切换系统"
      >
        <span className={styles.label}>切换系统</span>
      </Button>
    </Dropdown>
  )
}
