import { useRef, useState } from 'react'
import { Button, Dropdown, Tooltip, message, type MenuProps } from 'antd'
import { CheckOutlined, GlobalOutlined } from '@ant-design/icons'
import { sso } from '@/sso'
import type { LanguageOption } from '../sso'
import useLanguage from '../i18n/useLanguage'
import styles from './ThemeSwitch.module.css'

export default function LanguageSwitcher({ iconOnly = false }: { iconOnly?: boolean }) {
  const { label, langName, rtl, preference, language, languages } = useLanguage()
  const [items, setItems] = useState<LanguageOption[]>([])
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const [open, setOpen] = useState(false)
  const request = useRef(0)
  const current = preference === undefined ? language : preference
  const title = label('Language') + ' · ' + langName
  function load(nextOpen: boolean) {
    setOpen(nextOpen)
    const revision = ++request.current
    if (!nextOpen) return
    setItems(languages)
    setFailed(false)
    void sso
      .languages()
      .then((result) => {
        if (revision !== request.current) return
        if (!Array.isArray(result) || !result.length) throw new Error()
        setItems(result)
      })
      .catch(() => {
        if (revision === request.current) setFailed(true)
      })
  }
  async function change(id: number | null) {
    if (saving || preference === id) return
    setSaving(true)
    try {
      await sso.setLanguage(id)
    } catch {
      message.error(label('SaveFailed'))
    } finally {
      setSaving(false)
    }
  }
  const options: MenuProps['items'] = [
    { key: 'system', label: label('Follow'), onClick: () => void change(null) },
    { type: 'divider' },
    ...items.map((item) => ({
      key: String(item.language),
      label: (
        <span className={styles.option}>
          <bdi lang={item.langCode} dir={item.isFromRtl ? 'rtl' : 'ltr'}>
            {item.langName}
          </bdi>
          {item.language === current && <CheckOutlined aria-hidden />}
        </span>
      ),
      onClick: () => void change(item.language)
    }))
  ]
  const control = (
    <Dropdown
      open={open}
      placement={rtl ? 'bottomLeft' : 'bottomRight'}
      trigger={['click']}
      onOpenChange={load}
      menu={{
        selectable: true,
        selectedKeys: [current == null ? 'system' : String(current)],
        items:
          failed || !items.length
            ? [{ key: 'status', disabled: true, label: label(failed ? 'Failed' : 'Loading') }]
            : options
      }}
    >
      <Button
        type="text"
        icon={<GlobalOutlined aria-hidden />}
        className={(iconOnly ? styles.iconOnly : styles.compact) ?? ''}
        loading={saving}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={title}
        title={iconOnly ? undefined : title}
      >
        {!iconOnly && (
          <span className={styles.language}>
            <bdi>{langName}</bdi>
          </span>
        )}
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
