import { Alert, Button } from 'antd'
import useLanguage from '@shared/i18n/useLanguage'

export default function OptionsRetry({ onRetry }: { onRetry: () => void }) {
  const { ui } = useLanguage()
  return (
    <Alert
      type="warning"
      title="基础资料加载失败，已保留填写内容"
      action={
        <Button size="small" onClick={onRetry}>
          {ui('Button.Reload')}
        </Button>
      }
    />
  )
}
