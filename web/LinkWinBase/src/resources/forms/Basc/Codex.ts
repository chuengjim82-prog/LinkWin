import { getLanguage } from '@shared/i18n/languageStore'
import type { CodexDto, CodexInput } from '@/types/Basc/Codex'
import { nullableNumber, requiredNumber, type IntegerInputValue } from '@/resources/formValues'

export const dateParts = [
  { value: '', key: 'Codex.DateNone' },
  { value: 'Y', key: 'Codex.DateY' },
  { value: 'YM', key: 'Codex.DateYM' },
  { value: 'M1', key: 'Codex.DateM1' },
  { value: 'M2', key: 'Codex.DateM2' },
  { value: 'D1', key: 'Codex.DateD1' },
  { value: 'D2', key: 'Codex.DateD2' }
] as const
export function datePartOptions(text: ReturnType<typeof getLanguage>['reference']['text']) {
  return dateParts.map(({ value, key }) => ({ value, label: text(key) }))
}
export function datePartLabel(value: unknown, text = getLanguage().reference.text) {
  return text(dateParts.find((item) => item.value === value)?.key ?? 'Codex.DateNone')
}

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
    numLength: requiredNumber(v.numLength, getLanguage().reference.text('Codex.numLength'), 'byte'),
    numStart: requiredNumber(v.numStart, getLanguage().reference.text('Codex.numStart'), 'int32'),
    numLast: nullableNumber(v.numLast, getLanguage().reference.text('Codex.numLast'), 'int32'),
    dateLast: v.dateLast.trim() || null,
    isActived: v.isActived,
    remark: v.remark.trim() || null
  }
}
