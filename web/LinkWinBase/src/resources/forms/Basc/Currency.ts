import type { CurrencyDto, CurrencyCreateDto, CurrencyUpdateDto } from '@/types/Basc/Currency'
export interface CurrencyForm {
  code: string
  names: Record<string, string>
  symbol: string
  remark: string
}

export function currencyToForm(row?: CurrencyDto): CurrencyForm {
  return {
    code: row?.code ?? '',
    names: { ...row?.names },
    symbol: row?.symbol ?? '',
    remark: row?.remark ?? ''
  }
}

export function currencyToCreate(values: CurrencyForm): CurrencyCreateDto {
  return {
    code: values.code.trim(),
    names: values.names,
    symbol: values.symbol.trim(),
    remark: values.remark || null
  }
}

export function currencyToUpdate(values: CurrencyForm): CurrencyUpdateDto {
  return currencyToCreate(values)
}
