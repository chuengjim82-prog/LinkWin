import useLanguage from '@shared/i18n/useLanguage'
import { useMemo } from 'react'
import { Button, Select } from 'antd'
import { useLocationList } from './useLocationList'

export function useCountries(enabled: boolean) {
  const { rows, error, retry } = useLocationList('country', enabled)
  const { langCode, defaultCode } = useLanguage()
  const options = useMemo(
    () =>
      rows?.map(({ id, displayName, code2, code3, names }) => {
        const title = names?.[langCode] || names?.[defaultCode] || names?.zh || displayName
        const label =
          [...new Set([title, title === names?.en ? names?.zh : names?.en])]
            .filter(Boolean)
            .join(' ') +
          '（' +
          code2 +
          ' / ' +
          code3 +
          '）'
        return { value: id, label, search: [label, ...Object.values(names ?? {})].join(' ') }
      }),
    [rows, langCode, defaultCode]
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
  const { ui, reference } = useLanguage()
  const { options, error, retry } = countries

  return (
    <>
      <Select
        {...props}
        options={options}
        loading={!options && !error}
        disabled={!options}
        placeholder={reference.text('Country.Search')}
        showSearch={{ optionFilterProp: 'search' }}
        notFoundContent={reference.text(options?.length ? 'Country.NoMatch' : 'Country.NoData')}
        labelRender={({ label }) =>
          label ??
          (options
            ? reference.text('Country.Unavailable')
            : error
              ? ui('Message.LoadFailed')
              : ui('Message.LoadingHint'))
        }
      />
      {error && (
        <div role="alert">
          {reference.text('Country.LoadFailed', { error })}
          <Button type="link" onClick={retry}>
            {ui('Button.TryAgain')}
          </Button>
        </div>
      )}
    </>
  )
}
