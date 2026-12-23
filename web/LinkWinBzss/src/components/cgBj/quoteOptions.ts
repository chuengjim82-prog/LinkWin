export const settTypes = [
  { value: 'Ticket', label: '票结' },
  { value: 'week', label: '周结' },
  { value: 'Moon', label: '月结' }
]

export function currencyOption(item: { code: string; displayName: string }) {
  return {
    value: item.code,
    label: item.displayName ? `${item.code} - ${item.displayName}` : item.code
  }
}

export function templateLabel(item: { bjName: string; bjCode: string }) {
  return [item.bjCode, item.bjName].filter(Boolean).join(' - ')
}
