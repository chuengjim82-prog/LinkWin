import useQuoteText from '@/i18n/useQuoteText'
import useLanguage from '@shared/i18n/useLanguage'
import { AutoComplete, Button, type AutoCompleteProps } from 'antd'
import { useEffect, useState } from 'react'
import { currencyOptions } from './currencyCodes'

type Props = Pick<
  AutoCompleteProps<string>,
  'allowClear' | 'suffix' | 'popupMatchSelectWidth' | 'style' | 'onFocus'
> & {
  value?: string
  onChange?: (value: string) => void
  onSelect?: (value: string) => void
  disabled?: boolean
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

export default function CurrencyInput(props: Props) {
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
      defaultActiveFirstOption={false}
      popupMatchSelectWidth={props.popupMatchSelectWidth ?? 220}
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
