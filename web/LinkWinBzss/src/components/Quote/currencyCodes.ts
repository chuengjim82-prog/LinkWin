import { getQuoteText } from '@/i18n/useQuoteText'
import { loadCurrencies } from '@/api/Common/Quote'
import { currencyOption } from './quoteOptions'

export async function currencyOptions() {
  const rows = await loadCurrencies()
  return rows.filter((row) => !row.isDeleted && row.code).map(currencyOption)
}

export async function resolveCurrency(input: string) {
  const key = input.trim().toUpperCase()
  const match = (await currencyOptions()).find((item) => item.value.toUpperCase() === key)
  if (!match) throw new Error(getQuoteText('InvalidCurrency'))
  return match.value
}
