import { useRef, useState } from 'react'
import { Button, Dropdown, Tooltip, message, type MenuProps } from 'antd'
import { ClockCircleOutlined, CheckOutlined } from '@ant-design/icons'
import { sso } from '@/sso'
import type { TimeZoneOption } from '../sso'
import useLanguage from '../i18n/useLanguage'
import { browserZone, offsetLabel, supportedZone } from '../timeZone'
import styles from './ThemeSwitch.module.css'

export default function TimeZoneSwitcher() {
  const { label, rtl, zonePreference, timeZone } = useLanguage()
  const [items, setItems] = useState<TimeZoneOption[]>()
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const request = useRef(0)
  const title = label('TimeZone') + ' · ' + timeZone + ' (' + offsetLabel(timeZone) + ')'
  const device = browserZone()
  const localName = items?.find((item) => item.code === device)?.name ?? device
  function load(next: boolean) {
    setOpen(next)
    const revision = ++request.current
    if (!next) return
    setItems(undefined)
    void sso
      .timeZones()
      .then((rows) => {
        if (revision === request.current) setItems(rows.filter((row) => supportedZone(row.code)))
      })
      .catch(() => {
        if (revision === request.current) setItems([])
      })
  }
  async function change(code: string | null) {
    setOpen(false)
    if (saving || code === zonePreference) return
    setSaving(true)
    try {
      await sso.setTimeZone(code)
    } catch {
      message.error(label('ZoneSaveFailed'))
    } finally {
      setSaving(false)
    }
  }
  function option(code: string | null, name: string) {
    return {
      key: code ?? 'system',
      label: (
        <span className={styles.zoneOption}>
          <span>{code === zonePreference && <CheckOutlined aria-hidden />}</span>
          <bdi>{name}</bdi>
          <bdi dir="ltr">{offsetLabel(code ?? device)}</bdi>
        </span>
      ),
      onClick: () => void change(code)
    }
  }
  const options: MenuProps['items'] = [
    option(null, label('BrowserZone') + ' (' + localName + ')'),
    { type: 'divider' },
    ...(items?.length
      ? items.map((item) => option(item.code, item.name))
      : [{ key: 'status', disabled: true, label: label(items ? 'ZoneFailed' : 'ZoneLoading') }])
  ]
  return (
    <Tooltip title={open ? '' : title} placement="bottom">
      <span className={styles.tooltipWrap}>
        <Dropdown
          open={open}
          placement={rtl ? 'bottomLeft' : 'bottomRight'}
          trigger={['click']}
          onOpenChange={load}
          menu={{ selectable: true, selectedKeys: [zonePreference ?? 'system'], items: options }}
        >
          <Button
            type="text"
            icon={<ClockCircleOutlined aria-hidden />}
            loading={saving}
            className={styles.iconOnly ?? ''}
            aria-haspopup="menu"
            aria-expanded={open}
            aria-label={title}
          />
        </Dropdown>
      </span>
    </Tooltip>
  )
}
