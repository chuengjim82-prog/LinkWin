import { useEffect, useState } from 'react'
import useLanguage from '@shared/i18n/useLanguage'
import { loadPricingOptions } from '@/api/Basc/Option'
import type { OptionItem } from '@/types/Basc/Option'

export default function usePricingOptions() {
  const { base } = useLanguage()
  const [data, setData] = useState<[OptionItem[], OptionItem[]]>()
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    Promise.all([loadPricingOptions('RecMethod'), loadPricingOptions('PriceMode')]).then(
      (rows) => {
        if (active) setData(rows)
      },
      () => {
        if (active) setError(true)
      }
    )
    return () => {
      active = false
    }
  }, [attempt])
  const choices = (rows: OptionItem[] = []) =>
    rows.map((row) => ({
      value: Number(row.itemCode),
      label: row.names?.[base] || row.names?.zh || row.displayName || row.itemCode
    }))
  const methods = choices(data?.[0]).filter((x) => [1, 2].includes(x.value))
  const modes = choices(data?.[1]).filter((x) => [1, 2, 3, 4].includes(x.value))
  return {
    methods,
    modes,
    failed: error || (!!data && (methods.length !== 2 || modes.length !== 4)),
    loading: !data && !error,
    retry: () => {
      setError(false)
      setAttempt((a) => a + 1)
    }
  }
}
