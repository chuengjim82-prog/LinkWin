import useLanguage from '@shared/i18n/useLanguage'
import { useEffect, useState } from 'react'
import { Button, Flex, Select } from 'antd'
import type { LanguageOption } from '@shared/sso'
import { fetchLanguages } from '@/api/Auth/Login'

interface Props {
  active: boolean
  disabled: boolean
  value?: number | null
  onChange?: (value: number | null) => void
}

export default function LanguageSelect({ active, disabled, value, onChange }: Props) {
  const {
    ui,
    reference: { text }
  } = useLanguage()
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
        aria-label={text('User.language')}
        style={{ width: '100%' }}
        value={value ?? 0}
        onChange={(id) => onChange?.(id || null)}
        loading={!options && !failed}
        disabled={disabled || !options || failed}
        options={[
          { value: 0, label: text('User.DefaultLanguage') },
          ...(unavailable ? [{ value, label: text('User.InactiveLanguage'), disabled: true }] : []),
          ...(options ?? []).map((item) => ({ value: item.language, label: item.langName }))
        ]}
      />
      {failed && <Button onClick={() => setRevision((n) => n + 1)}>{ui('Button.TryAgain')}</Button>}
    </Flex>
  )
}
