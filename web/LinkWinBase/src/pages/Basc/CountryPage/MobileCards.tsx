import type { CountryDto } from '@/types/bzss'
import RecordCard, { type RecordCardProps } from '@/pages/Crud/RecordCard'
export default function MobileCards(props: RecordCardProps<CountryDto>) {
  return <RecordCard {...props} titleKey="names" subtitleKey="code2" />
}
