import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Select } from 'antd'
import useLanguage from '@shared/i18n/useLanguage'
import { ApiError } from '@/api'
import { LocationError, searchCities } from '@/api/Basc/Location'
import type { LocationRow } from '@/types/Basc/Location'

type City = Pick<LocationRow['city'], 'id' | 'names'>
type Props = {
  countryId?: number
  initialCity?: City
  id?: string
  disabled?: boolean
  value?: number
  onChange?: (value: number) => void
}
type Query = { keyword: string; page: number }
type Result = { query: Query; items: City[]; total: number; error?: unknown }

// 城市 ID 独立于搜索结果，编辑回显和再次搜索均无需加载整个国家的城市。
export default function CityIdSelect({ countryId, initialCity, ...props }: Props) {
  const {
    ui,
    langCode,
    defaultCode,
    reference: { text }
  } = useLanguage()
  const navigate = useNavigate()
  const [selected, setSelected] = useState(initialCity)
  const [query, setQuery] = useState<Query>()
  const [result, setResult] = useState<Result>()
  const [composing, setComposing] = useState(false)

  useEffect(() => {
    if (!countryId || !query || composing) return
    const controller = new AbortController()
    const { signal } = controller
    const timer = window.setTimeout(
      async () => {
        try {
          const { items, total } = await searchCities(countryId, query.keyword, query.page, signal)
          if (signal.aborted) return
          setResult((prev) => ({
            query,
            total,
            items: query.page === 1 ? items : [...(prev?.items ?? []), ...items]
          }))
        } catch (error) {
          if (signal.aborted) return
          if (error instanceof ApiError && error.status === 401) {
            void navigate('/login', { replace: true })
            return
          }
          setResult((prev) => ({ query, items: prev?.items ?? [], total: 0, error }))
        }
      },
      query.page === 1 ? 300 : 0
    )
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [countryId, query, composing, navigate])

  function search(value: string) {
    const keyword = value.trim()
    setQuery(keyword ? { keyword, page: 1 } : undefined)
    setResult(undefined)
  }

  function label(city: City) {
    return city.names[langCode] || city.names[defaultCode] || city.names.zh
  }
  const loading = !!query && result?.query !== query
  const rows = result?.items ?? []
  const error = !loading && result?.error
  const hint = !query
    ? text('Customer.CitySearch')
    : loading
      ? ui('Message.LoadingHint')
      : text('Customer.CityNoMatch')

  return (
    <div
      onCompositionStartCapture={() => setComposing(true)}
      onCompositionEndCapture={() => setComposing(false)}
    >
      <Select
        {...props}
        disabled={!countryId || props.disabled}
        placeholder={text(countryId ? 'Customer.CitySearch' : 'Customer.ChooseCountry')}
        loading={loading}
        options={rows.map((city) => ({ value: city.id, label: label(city) }))}
        showSearch={{ filterOption: false, onSearch: search }}
        onOpenChange={(open) => {
          if (!open) {
            setComposing(false)
            search('')
          }
        }}
        onChange={(id) => {
          setSelected(rows.find((city) => city.id === id))
          props.onChange?.(id)
        }}
        labelRender={({ value, label: current }) =>
          selected && selected.id === value
            ? label(selected) || text('Customer.CityNoMatch')
            : current
        }
        onPopupScroll={({ currentTarget: box }) => {
          if (
            query &&
            result &&
            !loading &&
            rows.length < result.total &&
            box.scrollTop + box.clientHeight >= box.scrollHeight - 20
          )
            setQuery({ ...query, page: query.page + 1 })
        }}
        notFoundContent={hint}
        popupRender={(menu) =>
          error && query ? (
            <div role="alert" onMouseDown={(event) => event.preventDefault()}>
              {text('Customer.CityFailed', {
                error:
                  error instanceof LocationError
                    ? text(error.key, { name: text('Customer.cityName') })
                    : error instanceof ApiError
                      ? error.message
                      : ui('Message.LoadFailed')
              })}
              <Button type="link" onClick={() => setQuery({ ...query })}>
                {ui('Button.TryAgain')}
              </Button>
            </div>
          ) : (
            menu
          )
        }
      />
    </div>
  )
}
