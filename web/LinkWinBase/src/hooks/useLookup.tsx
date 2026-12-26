import { useEffect, useState } from 'react'
import { Alert, Button } from 'antd'
import useLanguage from '@shared/i18n/useLanguage'

// 仅重试字典请求，不重建业务表单或刷新列表。
export function useLookup<T>(load: (signal: AbortSignal) => Promise<T>, message: string) {
  const { ui, langCode } = useLanguage()
  const [attempt, retry] = useState(0)
  const [result, setResult] = useState<{ data?: T; attempt: number; langCode: string }>()
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    void load(signal)
      .then((data) => {
        if (!signal.aborted) setResult({ data, attempt, langCode })
      })
      .catch(() => {
        if (!signal.aborted) setResult({ attempt, langCode })
      })
    return () => controller.abort()
  }, [attempt, langCode, load])
  const loading = result?.attempt !== attempt || result.langCode !== langCode
  const data = loading ? undefined : result.data
  const failure =
    !loading && !data ? (
      <Alert
        type="warning"
        showIcon
        title={message}
        action={<Button onClick={() => retry((n) => n + 1)}>{ui('Button.TryAgain')}</Button>}
      />
    ) : null
  return { loading, data, failure }
}
