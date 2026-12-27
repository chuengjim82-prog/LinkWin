import useLanguage from '@shared/i18n/useLanguage'
import { Select } from 'antd'
import { useSupplierTypes } from '@/components/useSupplierTypes'
type Props = {
  filter?: boolean
  shortLabel?: string | undefined
  source?: ReturnType<typeof useSupplierTypes>
  id?: string
} & (
  | { multiple?: false; value?: string | undefined; onChange?: (value: string | undefined) => void }
  | { multiple: true; value?: string[]; onChange?: (value: string[]) => void }
)
export default function SuppTypeSelect(props: Props) {
  const { multiple, filter = false, shortLabel, source, id, value } = props

  const {
    ui,
    reference: { text }
  } = useLanguage()
  const local = useSupplierTypes(!source)
  const { options: choices, loading, failed, retry } = source ?? local
  const options = [...choices]
  const selected = Array.isArray(value) ? value : value ? [value] : []
  for (const code of selected) {
    if (!options.some((option) => option.value === code))
      options.push({ value: code, label: code, search: code })
  }

  return (
    <Select
      id={id}
      aria-label={filter ? text('FeeItem.Supplier') : undefined}
      allowClear
      loading={loading}
      mode={multiple ? 'multiple' : undefined}
      value={multiple ? selected : selected[0]}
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
      onChange={(next) => {
        if (props.multiple) props.onChange?.(Array.isArray(next) ? next : [])
        else props.onChange?.(typeof next === 'string' ? next : undefined)
      }}
    />
  )
}
