export const pages: Record<string, string[]> = {
  Payable: [],
  SupplierStatement: ['StatementAP', 'ReplyAP'],
  Payment: ['PayRequest', 'Prepay', 'Approve', 'Release', 'Pay', 'Return'],
  PayWriteOff: ['PayApply', 'Offset', 'Undo'],
  SupplierLedger: [],
  EmployeeAdvance: ['Advance'],
  Receivable: [],
  CustomerStatement: ['StatementAR', 'ReplyAR'],
  Receipt: ['Receive', 'Claim', 'CustomerRefund', 'SupplierRefund'],
  RecWriteOff: ['ReceiveApply', 'Offset', 'Undo'],
  CustomerLedger: [],
  Transaction: ['Import', 'VerifyBank'],
  Reconcile: ['Match', 'Unmatch'],
  Adjustment: [],
  ArBalance: [],
  ApBalance: [],
  ArAge: [],
  ApAge: [],
  CashFlow: [],
  Daily: [],
  Margin: [],
  Outlay: [],
  Desk: []
}
export const fields: Record<string, string[]> = {
  PayRequest: ['sourceId', 'amount'],
  Prepay: ['partyId', 'currency', 'amount'],
  Approve: ['sourceId', 'accountId', 'targetId', 'amount'],
  Release: ['sourceId', 'targetId'],
  Pay: ['sourceId', 'targetId', 'amount'],
  Return: ['sourceId'],
  Advance: ['sourceId', 'targetId', 'amount'],
  Receive: ['accountId', 'partyId', 'amount'],
  Claim: ['sourceId', 'partyId'],
  CustomerRefund: ['sourceId', 'amount'],
  SupplierRefund: ['sourceId', 'accountId', 'amount'],
  ReceiveApply: ['sourceId', 'targetId', 'amount', 'received'],
  PayApply: ['sourceId', 'targetId', 'amount', 'received'],
  Undo: ['sourceId'],
  Offset: ['sourceId', 'targetId', 'amount', 'received'],
  StatementAR: ['partyId', 'currency', 'lines'],
  StatementAP: ['partyId', 'currency', 'lines'],
  ReplyAR: ['sourceId', 'amount'],
  ReplyAP: ['sourceId', 'amount'],
  Import: ['accountId', 'bankRows'],
  VerifyBank: ['accountId', 'sourceId'],
  Match: ['accountId', 'lines'],
  Unmatch: ['accountId', 'sourceId']
}
export type DeskRow = { id: number; [key: string]: string | number | null }
export type Choice = { id: number; companyId?: number; label: string; kind: string }
export type BankRow = {
  externalId: string | null
  businessDate: string
  postingDate: string
  amount: string
  balance: string | null
  evidence: string
}
export type Command = {
  companyId: number
  businessDate: string
  evidence: string
  sourceId?: number
  targetId?: number
  accountId?: number
  partyId?: number
  amount?: string
  received?: string
  currency?: string
  lines?: { id: number; targetId?: number; amount: string }[]
  bankRows?: BankRow[]
}
export function readBankCsv(text: string): BankRow[] {
  const rows: string[][] = []
  let quoted = false,
    field = '',
    row: string[] = []
  const source = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n') + '\n'
  for (let i = 0; i < source.length; i++) {
    const ch = source[i]
    if (ch === '"') {
      if (quoted && source[i + 1] === '"') {
        field += '"'
        i++
      } else quoted = !quoted
    } else if (!quoted && (ch === ',' || ch === '\n')) {
      row.push(field.trim())
      field = ''
      if (ch === '\n') {
        if (row.some(Boolean)) rows.push(row)
        row = []
      }
    } else field += ch
  }
  const headers = rows.shift()
  if (quoted || !headers || rows.length === 0 || rows.length > 5000) throw Error('csv')
  const keys = ['externalId', 'businessDate', 'postingDate', 'amount', 'balance', 'evidence']
  const cols = keys.map((k) => headers.indexOf(k))
  if (cols.includes(-1) || new Set(headers).size !== headers.length) throw Error('headers')
  const money = /^-?\d{1,18}(\.\d{1,2})?$/
  const date = /^\d{4}-\d{2}-\d{2}$/
  return rows.map((values) => {
    const [externalId, businessDate, postingDate, amount, balance, evidence] = cols.map(
      (i) => values[i]
    )
    if (
      values.length !== headers.length ||
      !date.test(businessDate) ||
      !date.test(postingDate) ||
      !money.test(amount) ||
      Number(amount) === 0 ||
      (balance && !money.test(balance)) ||
      !evidence
    )
      throw Error('row')
    return {
      externalId: externalId || null,
      businessDate,
      postingDate,
      amount,
      balance: balance || null,
      evidence
    }
  })
}
