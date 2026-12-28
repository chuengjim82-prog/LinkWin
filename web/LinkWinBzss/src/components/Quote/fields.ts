import { getQuoteText } from '@/i18n/useQuoteText'
import type { SelectProps } from 'antd'
import { getLanguage } from '@shared/i18n/useLanguage'
import type { ComponentType } from 'react'
import type { ItemValues } from '@/types/Common/BjItem'
import type { PurchaseQuote } from '@/types/FinsCg/BjInfo'
import type { PurchaseTemplate } from '@/types/FinsCg/BjTplInfo'

export type Row = { id: number }
export type Choice = {
  value: number | string
  label: string
  searchText?: string
  disabled?: boolean
}

// 主键、明细所属单据和审核状态均不参与行内编辑。
type EditableKey =
  | Exclude<keyof ItemValues, 'unit' | 'feeItemId'>
  | Exclude<keyof PurchaseTemplate | keyof PurchaseQuote, 'id' | 'statusi' | 'statuss'>
export type Field<T extends Row> = {
  key: keyof T & EditableKey
  title: string
  align?: 'left' | 'center' | 'right'
  width: number
  skip?: (row: T) => boolean
  display?: (row: T) => string
} & (
  | { kind: 'text' | 'remark'; max: number }
  | { kind: 'integer' | 'decimal' | 'date' | 'currency' }
  | { kind: 'switch' }
  | {
      kind: 'select'
      options: Choice[]
      component?: ComponentType<SelectProps<number | string>>
      optional?: boolean
      loading?: boolean
      locked?: string
      loadError?: string
      retry?: () => void
      pick?: (row: T, value: number) => T
      requiredProduct?: Field<T>
    }
)

export function fieldText<T extends Row>(row: T, field: Field<T>) {
  const value = row[field.key]
  if (field.kind === 'date' && typeof value === 'string') return value.slice(0, 10)
  return typeof value === 'number' || typeof value === 'string' ? String(value) : ''
}

// PUT 使用 JSON 数字。去掉无意义的前后零，再和实际会发送的数字文本比较。
function decimalText(text: string) {
  const [whole, fraction = ''] = text.replace(/^[+-]/, '').split('.')
  const integer = whole.replace(/^0+/, '') || '0'
  const digits = fraction.replace(/0+$/, '')
  const unsigned = digits ? integer + '.' + digits : integer
  return text.startsWith('-') && unsigned !== '0' ? '-' + unsigned : unsigned
}

export function readInput<T extends Row>(row: T, field: Field<T>, input: string): T {
  if (field.kind === 'switch' || field.kind === 'select') return row
  const text = input.trim()
  if (!text && field.kind !== 'remark')
    throw new Error(getLanguage().ui('Form.Fill', { name: field.title }))
  if (field.kind === 'currency') return { ...row, [field.key]: text.toUpperCase() }
  if (field.kind === 'date') return { ...row, [field.key]: text }
  if (field.kind === 'text' || field.kind === 'remark') {
    if (input.length > field.max)
      throw new Error(getQuoteText('MaxChars', { name: field.title, max: field.max }))
    return { ...row, [field.key]: field.kind === 'remark' ? text : input }
  }
  const value = Number(text)
  if (field.kind === 'integer') {
    if (!/^[+-]?\d+$/.test(text) || value < -2147483648 || value > 2147483647) {
      throw new Error(getQuoteText('IntegerRequired', { name: field.title }))
    }
  } else if (!/^[+-]?(?:\d+(?:\.\d{0,3})?|\.\d{1,3})$/.test(text) || !Number.isFinite(value)) {
    throw new Error(getQuoteText('DecimalRequired', { name: field.title }))
  } else if (String(value) !== decimalText(text)) {
    throw new Error(getQuoteText('InvalidPrecision', { name: field.title }))
  }
  return { ...row, [field.key]: value }
}
