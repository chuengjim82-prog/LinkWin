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
  const options = useMemo(() => {
    if (!rows || !hasCountry) return undefined
    // 接口只保存本地名。同一国家的同名城市共用一个选项，保留所有英文名供搜索。
    const names = new Map<string, Set<string>>()
    for (const city of rows) {
      if (city.countryId !== countryId) continue
      const local = city.nameLc
      const english = city.nameEn.trim()
      const aliases = names.get(local) ?? new Set<string>()
      if (english && english !== local) aliases.add(english)
      names.set(local, aliases)
    }
    return Array.from(names, ([local, aliases]) => {
      const search = [local, ...aliases].join(' ')
      const disabled = local.length > cityNameLimit
      return {
        value: local,
        search,
        label: disabled ? `（本地名超过 ${cityNameLimit} 个字符）${search}` : search,
        disabled
      }
    })
  }, [rows, countryId, hasCountry])

  return (
    <>
      <Select
        {...props}
        key={countryId}
        value={value ?? undefined}
        options={options}
        loading={hasCountry && !rows && !error}
        disabled={!options}
        placeholder={hasCountry ? '搜索城市本地名或英文名' : '请先选择国家'}
        showSearch={{ optionFilterProp: 'search' }}
        notFoundContent={options?.length ? '未找到匹配的城市' : '该国家暂无城市数据'}
        // 历史手填名称只用于回显，不加入可选列表，也不因加载失败而清空。
        labelRender={({ label }) => label ?? value}
      />
      {error && (
        <div role="alert">
          城市加载失败，{error}
          <Button type="link" onClick={retry}>
            重试
          </Button>
        </div>
      )}
    </>
  )
}
