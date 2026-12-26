import useLanguage from '@shared/i18n/useLanguage'
import { Select } from 'antd'
import { useSupplierTypes } from '@/components/useSupplierTypes'
export default function SuppTypeSelect({
  filter = false,
  shortLabel,
  source,
  id,
  value,
  onChange
}: {
  filter?: boolean
  shortLabel?: string | undefined
  source?: ReturnType<typeof useSupplierTypes>
  id?: string
  value?: string | number | boolean | null
  onChange?: (value: string | undefined) => void
}) {
  const {
    ui,
    reference: { text }
  } = useLanguage()
  const local = useSupplierTypes(!source)
  const { options: choices, loading, failed, retry } = source ?? local
  const options = [...choices]
  const current = typeof value === 'string' ? value.trim() : ''
  if (current && !options.some((option) => option.value === current)) {
    options.push({ value: current, label: current, search: current })
  }

  return (
    <Select
      id={id}
      aria-label={filter ? text('FeeItem.Supplier') : undefined}
      allowClear
      loading={loading}
      value={current || undefined}
      options={options}
      showSearch={{
        filterOption: (input, option) =>
          String(option?.search ?? '')
            .toLowerCase()
            .includes(input.trim().toLowerCase())
      }}
      placeholder={
        shortLabel ?? (filter ? text('FeeItem.Supplier') : text('FeeItem.SelectSupplier'))
      }
      notFoundContent={
        failed ? (
          <button type="button" onClick={retry}>
            {ui('Button.Reload')}
          </button>
        ) : (
          text('FeeItem.NoSupplier')
        )
      }
      onChange={(next) => onChange?.(typeof next === 'string' ? next : undefined)}
    />
  )
}
