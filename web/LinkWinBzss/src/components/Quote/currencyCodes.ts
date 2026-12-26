import { getQuoteText } from '@/i18n/useQuoteText'
import { loadAll } from '@/api/loadAll'
import { currencyOption } from './quoteOptions'

type Currency = { code: string; displayName: string; isDeleted?: boolean }

export async function currencyOptions() {
  const rows = await loadAll<Currency>('/base/api/basc/currencies')
  return rows.filter((row) => !row.isDeleted && row.code).map(currencyOption)
}

export async function resolveCurrency(input: string) {
  const key = input.trim().toUpperCase()
  const match = (await currencyOptions()).find((item) => item.value.toUpperCase() === key)
  if (!match) throw new Error(getQuoteText()('InvalidCurrency'))
  return match.value
}
