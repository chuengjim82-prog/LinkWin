import useQuoteText from '@/i18n/useQuoteText'
import useLanguage from '@shared/i18n/useLanguage'
import { AutoComplete, Button } from 'antd'
import { useEffect, useState } from 'react'
import { currencyOptions } from './currencyCodes'

type Props = {
  value?: string
  onChange?: (value: string) => void
  onSelect?: (value: string) => void
  disabled?: boolean
  autoOpen?: boolean
}

export default function CurrencyInput({ autoOpen, ...props }: Props) {
  const text = useQuoteText()
  const { ui } = useLanguage()
  const [options, setOptions] = useState<Awaited<ReturnType<typeof currencyOptions>>>()
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    currencyOptions().then(
      (rows) => {
        if (active) setOptions(rows)
      },
      () => {
        if (active) setFailed(true)
      }
    )
    return () => {
      active = false
    }
  }, [attempt])
  return (
    <AutoComplete
      {...props}
      placeholder={text('CurrencyHint')}
      defaultOpen={autoOpen}
      autoFocus={autoOpen}
      defaultActiveFirstOption={false}
      popupMatchSelectWidth={220}
      options={options}
      filterOption={(text, option) =>
        !text ||
        !!options?.some((item) => item.value === text) ||
        !!option?.label.toUpperCase().includes(text.trim().toUpperCase())
      }
      notFoundContent={
        failed ? (
          <Button
            type="link"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              setFailed(false)
              setAttempt((n) => n + 1)
            }}
          >
            {text('Retry')}
          </Button>
        ) : options ? (
          text('NoCurrencies')
        ) : (
          ui('Message.LoadingHint')
        )
      }
    />
  )
}
