import useLanguage from '@shared/i18n/useLanguage'
import { useMemo } from 'react'
import { Button, Form, Select } from 'antd'
import { useLocationList } from './useLocationList'

// 城市库允许 100 个字符，但客户和公司的 cityName 只能保存 50 个字符。
const cityNameLimit = 50

type CitySelectProps = {
  id?: string
  value?: string | null
  onChange?: (name: string | undefined) => void
  allowClear: boolean
}

export default function CitySelect({ value, ...props }: CitySelectProps) {
  const countryId = Form.useWatch<number | undefined>('countryId')
  const hasCountry = countryId != null
  const { rows, error, retry } = useLocationList('city', hasCountry, countryId)
  const {
    ui,
    langCode,
    defaultCode,
    reference: { text }
  } = useLanguage()
  const options = useMemo(() => {
    if (!rows || !hasCountry) return undefined
    // 接口只保存本地名。同一国家的同名城市共用一个选项，保留所有译名供搜索。
    const labels = new Map<string, string>()
    const names = new Map<string, Set<string>>()
    for (const city of rows) {
      if (city.countryId !== countryId) continue
      const local = city.nameLc
      const english = city.nameEn.trim()
      const aliases = names.get(local) ?? new Set<string>()
      if (english && english !== local) aliases.add(english)
      for (const text of Object.values(city.names ?? {})) if (text) aliases.add(text)
      const title = city.names?.[langCode] || city.names?.[defaultCode] || city.names?.zh || local
      if (!labels.has(local))
        labels.set(local, [title, title === local ? english : local].filter(Boolean).join(' '))
      names.set(local, aliases)
    }
    return Array.from(names, ([local, aliases]) => {
      const search = [local, ...aliases].join(' ')
      const disabled = local.length > cityNameLimit
      return {
        value: local,
        search,
        label: disabled
          ? text('Customer.LongCity', { limit: cityNameLimit, name: search })
          : labels.get(local),
        disabled
      }
    })
  }, [rows, countryId, hasCountry, langCode, defaultCode, text])

  return (
    <>
      <Select
        {...props}
        key={countryId}
        value={value ?? undefined}
        options={options}
        loading={hasCountry && !rows && !error}
        disabled={!options}
        placeholder={text(hasCountry ? 'Customer.CitySearch' : 'Customer.ChooseCountry')}
        showSearch={{ optionFilterProp: 'search' }}
        notFoundContent={text(options?.length ? 'Customer.CityNoMatch' : 'Customer.CityEmpty')}
        // 历史手填名称只用于回显，不加入可选列表，也不因加载失败而清空。
        labelRender={({ label }) => label ?? value}
      />
      {error && (
        <div role="alert">
          {text('Customer.CityFailed', { error })}
          <Button type="link" onClick={retry}>
            {ui('Button.TryAgain')}
          </Button>
        </div>
      )}
    </>
  )
}
