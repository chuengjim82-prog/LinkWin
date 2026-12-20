import useLanguage from '@shared/i18n/useLanguage'
import { useEffect, useState } from 'react'
import { Button, Flex, Select } from 'antd'
import type { LanguageOption } from '@shared/sso'
import { fetchLanguages } from '@/api/auth'

interface Props {
  active: boolean
  disabled: boolean
  value?: number | null
  onChange?: (value: number | null) => void
}

export default function LanguageSelect({ active, disabled, value, onChange }: Props) {
  const { ui } = useLanguage()
  const [options, setOptions] = useState<LanguageOption[]>()
  const [failed, setFailed] = useState(false)
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    if (!active) return
    let alive = true
    fetchLanguages()
      .then((data) => {
        if (alive) {
          setOptions(data)
          setFailed(false)
        }
      })
      .catch(() => {
        if (alive) setFailed(true)
      })
    return () => {
      alive = false
    }
  }, [active, revision])

  const unavailable = value && options && !options.some((option) => option.language === value)
  return (
    <Flex gap={8}>
      <Select<number>
        aria-label="默认语言"
        style={{ width: '100%' }}
        value={value ?? 0}
        onChange={(id) => onChange?.(id || null)}
        loading={!options && !failed}
        disabled={disabled || !options || failed}
        options={[
          { value: 0, label: '跟随系统默认语言' },
          ...(unavailable ? [{ value, label: '已停用（跟随系统）', disabled: true }] : []),
          ...(options ?? []).map((item) => ({ value: item.language, label: item.langName }))
        ]}
      />
      {failed && <Button onClick={() => setRevision((n) => n + 1)}>{ui('Button.TryAgain')}</Button>}
    </Flex>
  )
}
