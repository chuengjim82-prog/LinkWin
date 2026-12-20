import { nullableNumber, requiredNumber, type IntegerInputValue } from '../formValues'

export const dateParts = [
  { value: '', label: '无' },
  { value: 'Y', label: '4位年' },
  { value: 'YM', label: '4位年月' },
  { value: 'M1', label: '6位年月' },
  { value: 'M2', label: '2位月份' },
  { value: 'D1', label: '6位年月日' },
  { value: 'D2', label: '8位年月日' }
]
export function datePartLabel(value: unknown) {
  return dateParts.find((item) => item.value === value)?.label ?? '无'
}

export interface CodexInput {
  code: string
  name: string
  prefix: string
  datePart: string | null
  numBreak: string
  numLength: number
  numStart: number
  numLast: number | null
  dateLast: string | null
  isActived: boolean
  remark: string | null
}
export type CodexDto = CodexInput & { id: number }
export interface CodexForm {
  code: string
  name: string
  prefix: string
  datePart: string
  numBreak: string
  numLength: IntegerInputValue
  numStart: IntegerInputValue
  numLast: IntegerInputValue
  dateLast: string
  isActived: boolean
  remark: string
}
export function toForm(row?: CodexDto): CodexForm {
  return {
    code: row?.code ?? '',
    name: row?.name ?? '',
    prefix: row?.prefix ?? '',
    datePart: row?.datePart ?? '',
    numBreak: row?.numBreak ?? '',
    numLength: row?.numLength ?? null,
    numStart: row?.numStart ?? null,
    numLast: row?.numLast ?? null,
    dateLast: row?.dateLast ?? '',
    isActived: row?.isActived ?? true,
    remark: row?.remark ?? ''
  }
}
export function toInput(v: CodexForm): CodexInput {
  return {
    code: v.code.trim(),
    name: v.name.trim(),
    prefix: v.prefix.trim(),
    datePart: v.datePart || null,
    numBreak: v.numBreak ?? '',
    numLength: requiredNumber(v.numLength, '值长度', 'byte'),
    numStart: requiredNumber(v.numStart, '开始值', 'int32'),
    numLast: nullableNumber(v.numLast, '最后值', 'int32'),
    dateLast: v.dateLast.trim() || null,
    isActived: v.isActived,
    remark: v.remark.trim() || null
  }
}
