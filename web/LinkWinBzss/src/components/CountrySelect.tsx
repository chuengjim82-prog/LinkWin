import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Select } from 'antd'
import { ApiError, api } from '@/api'

type Country = { id: number; cnName: string; enName: string; code2: string; code3: string }
type CountryPage = { total: number; items: Country[] }
type Option = { value: number; label: string }

async function loadCountries(signal: AbortSignal) {
  // 接口单页最多 200 条，取全后再本地搜索，确保后续页的国家也能回显。
  const options: Option[] = []
  for (let page = 1; ; page++) {
    const { items, total } = await api<CountryPage>(`/base/api/base/country?page=${page}&size=200`, { signal })
    for (const country of items) {
      const { id, cnName, enName, code2, code3 } = country
      options.push({ value: id, label: `${cnName} ${enName}（${code2} / ${code3}）` })
    }
    if (options.length >= total) return options
    if (!items.length) throw new Error('国家列表不完整')
  }
}

export function useCountries(enabled: boolean) {
  const navigate = useNavigate()
  const [options, setOptions] = useState<Option[]>()
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    const { signal } = controller
    loadCountries(signal).then((items) => {
      if (!signal.aborted) setOptions(items)
    }).catch((reason) => {
      if (signal.aborted) return
      if (reason instanceof ApiError && reason.status === 401) {
        navigate('/login', { replace: true })
        return
      }
      setError(reason instanceof Error ? reason.message : '请求失败')
    })
    return () => controller.abort()
  }, [enabled, attempt, navigate])

  function retry() {
    setError('')
    setAttempt((current) => current + 1)
  }

  return { options, error, retry }
}

type CountrySelectProps = {
  countries: ReturnType<typeof useCountries>
  id?: string
  value?: number
  onChange?: (id: number) => void
}

export default function CountrySelect({ countries, ...props }: CountrySelectProps) {
  const { options, error, retry } = countries

  return (
    <>
      <Select
        {...props}
        options={options}
        loading={!options && !error}
        disabled={!options}
        placeholder="搜索国家名称或代码"
        showSearch={{ optionFilterProp: 'label' }}
        notFoundContent={options?.length ? '未找到匹配的国家' : '暂无国家数据'}
        labelRender={({ label }) => label ?? (options ? '国家不可用' : error ? '加载失败' : '加载中…')}
      />
      {error && (
        <div role="alert">
          国家加载失败，{error}
          <Button type="link" onClick={retry}>重试</Button>
        </div>
      )}
    </>
  )
}
