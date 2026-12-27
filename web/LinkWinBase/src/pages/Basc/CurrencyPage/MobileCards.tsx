import type { CurrencyDto } from '@/types/bzss'
import RecordCard, { type RecordCardProps } from '@/pages/Crud/RecordCard'
export default function MobileCards(props: RecordCardProps<CurrencyDto>) {
  return <RecordCard {...props} titleKey="names" subtitleKey="code" />
}
