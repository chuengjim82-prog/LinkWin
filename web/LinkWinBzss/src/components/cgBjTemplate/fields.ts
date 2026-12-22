export type Row = { id: number }
export type Choice = { value: number; label: string; searchText?: string }

export type Field<T extends Row> = {
  key: Exclude<keyof T & string, 'id'>
  title: string
  width: number
  display?: (row: T) => string
} & (
  | { kind: 'text' | 'remark'; max: number }
  | { kind: 'integer' | 'decimal' }
  | { kind: 'switch' }
  | {
      kind: 'select'
      options: Choice[]
      optional?: boolean
      loading?: boolean
      locked?: string
      loadError?: string
      retry?: () => void
      pick?: (row: T, value: number) => T
      requiredUnit?: Field<T>
    }
)

export function fieldText<T extends Row>(row: T, field: Field<T>) {
  const value = row[field.key]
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
  if (!text && field.kind !== 'remark') throw new Error('请填写' + field.title)
  if (field.kind === 'text' || field.kind === 'remark') {
    if (input.length > field.max) throw new Error(`${field.title}不能超过 ${field.max} 个字符`)
    return { ...row, [field.key]: field.kind === 'remark' ? text : input }
  }
  const value = Number(text)
  if (field.kind === 'integer') {
    if (!/^[+-]?\d+$/.test(text) || value < -2147483648 || value > 2147483647) {
      throw new Error(field.title + '应为有效整数')
    }
  } else if (!/^[+-]?(?:\d+(?:\.\d{0,3})?|\.\d{1,3})$/.test(text) || !Number.isFinite(value)) {
    throw new Error(field.title + '应为数字，最多三位小数')
  } else if (String(value) !== decimalText(text)) {
    throw new Error(field.title + '超出可保存的精度，请检查数值')
  }
  return { ...row, [field.key]: value }
}
