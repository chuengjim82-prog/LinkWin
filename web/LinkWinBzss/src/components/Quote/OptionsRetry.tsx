import { getQuoteText } from '@/i18n/useQuoteText'
import { Alert, Button } from 'antd'
import useLanguage from '@shared/i18n/useLanguage'

export default function OptionsRetry({ onRetry }: { onRetry: () => void }) {
  const { ui } = useLanguage()
  return (
    <Alert
      type="warning"
      title={getQuoteText('KeepInputs')}
      action={
        <Button size="small" onClick={onRetry}>
          {ui('Button.Reload')}
        </Button>
      }
    />
  )
}
