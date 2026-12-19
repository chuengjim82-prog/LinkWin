import useLanguage from '@shared/i18n/useLanguage'

export type FeeItem = { id: number; displayName: string; names: Record<string, string> }

export default function useFeeName() {
  const { langCode, defaultCode } = useLanguage()
  function feeName(item?: FeeItem) {
    return (
      item?.names?.[langCode] ||
      item?.names?.[defaultCode] ||
      item?.names?.zh ||
      item?.displayName ||
      ''
    )
  }
  function feeOption(item: FeeItem) {
    const label = feeName(item)
    return {
      value: item.id,
      label,
      searchText: [label, ...Object.values(item.names ?? {})].join(' ')
    }
  }
  return { feeName, feeOption }
}
