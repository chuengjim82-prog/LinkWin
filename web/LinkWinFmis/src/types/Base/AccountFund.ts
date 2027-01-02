export type AccountFundInput = {
  statusi: number
  companyId?: number | null
  openDate?: string | null
  shortName: string
  accountType: number
  accountName: string
  accountNum: string
  accountBank: string
  countryId: number
  currency: string
  allowMinus: boolean
  makerId: number
  needApprove: boolean
  approveType: number
  approverId: number
  reconcilerId: number
  remark?: string
  openAmount: string
}
export type AccountFund = AccountFundInput & {
  id: number
  calcAmount: string
  tranAmount: string
  frozenAmount: string
  lastPostingTime?: string | null
  lastReconcileDate?: string | null
  rowVer: string
  lastBankDate?: string | null
}
export type Choice = { kind: string; code: string; label: string }
export const categories = {
  accountType: 'FundAcctType',
  approveType: 'FundAprvType',
  currency: 'currency',
  companyId: 'company',
  countryId: 'country',
  makerId: 'user',
  approverId: 'user',
  reconcilerId: 'user'
} as const
export function choicesFor(choices: Choice[], key: keyof typeof categories) {
  return choices
    .filter((x) => x.kind === categories[key])
    .map((x) => ({
      value: key === 'currency' ? x.code : Number(x.code),
      label: key === 'currency' ? x.code + ' · ' + x.label : x.label
    }))
}

export const statusLabels = ['inactive', 'normal', 'frozen', 'disabled', 'closed'] as const

export function accountPayload(row: AccountFund | null, values: AccountFundInput) {
  return row ? { ...values, openAmount: undefined, rowVer: row.rowVer } : values
}
