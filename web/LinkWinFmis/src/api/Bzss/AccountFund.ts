import { api } from '@/api'
import {
  accountPayload,
  type AccountFund,
  type Choice,
  type AccountFundInput
} from '@/types/Bzss/AccountFund'

export const accountFundPath = '/fmis/api/bzss/account-fund'

export function saveAccountFund(row: AccountFund | null, input: AccountFundInput) {
  const body = JSON.stringify(accountPayload(row, input))
  return !row
    ? api<number>(accountFundPath, { method: 'POST', body })
    : api<void>(accountFundPath + '/' + row.id, { method: 'PUT', body })
}

export function deleteAccountFund(row: AccountFund) {
  const query = new URLSearchParams({ rowVer: row.rowVer })
  return api<void>(accountFundPath + '/' + row.id + '?' + query.toString(), { method: 'DELETE' })
}

export function loadChoices(signal: AbortSignal) {
  return api<Choice[]>(accountFundPath + '/choices', { signal })
}
