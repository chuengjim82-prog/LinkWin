import useQuoteText from '@/i18n/useQuoteText'

// 标签跟随界面语言，value 保持接口使用的结算编码。
export function useSettlementOptions() {
  const text = useQuoteText()
  return [
    { value: 'Ticket', label: text('Ticket') },
    { value: 'week', label: text('Week') },
    { value: 'Moon', label: text('Month') }
  ]
}

export function currencyOption(item: { code: string; displayName: string }) {
  return {
    value: item.code,
    label: item.displayName ? `${item.code} - ${item.displayName}` : item.code
  }
}

export function templateLabel(item: { bjName: string; bjCode: string }) {
  return [item.bjCode, item.bjName].filter(Boolean).join(' - ')
}
