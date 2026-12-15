import { useMemo } from 'react'
import { Button, Select } from 'antd'
import { useLocationList } from './useLocationList'

export function useCountries(enabled: boolean) {
  const { rows, error, retry } = useLocationList('country', enabled)
  const options = useMemo(
    () =>
      rows?.map(({ id, cnName, enName, code2, code3 }) => ({
        value: id,
        label: `${cnName} ${enName}（${code2} / ${code3}）`
      })),
    [rows]
  )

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
        labelRender={({ label }) =>
          label ?? (options ? '国家不可用' : error ? '加载失败' : '加载中…')
        }
      />
      {error && (
        <div role="alert">
          国家加载失败，{error}
          <Button type="link" onClick={retry}>
            重试
          </Button>
        </div>
      )}
    </>
  )
}
