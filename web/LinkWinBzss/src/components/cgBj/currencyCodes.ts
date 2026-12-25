import { loadAll } from '@/api/loadAll'
import { currencyOption } from './quoteOptions'

type Currency = { code: string; displayName: string; isDeleted?: boolean }

export async function currencyOptions() {
  const rows = await loadAll<Currency>('/base/api/base/currency')
  return rows.filter((row) => !row.isDeleted && row.code).map(currencyOption)
}

export async function resolveCurrency(input: string) {
  const key = input.trim().toUpperCase()
  const match = (await currencyOptions()).find((item) => item.value.toUpperCase() === key)
  if (!match) throw new Error('币种编码无效，请从列表中选择')
  return match.value
}
