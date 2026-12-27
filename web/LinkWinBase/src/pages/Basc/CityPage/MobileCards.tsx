import type { CityDto } from '@/types/Basc/City'
import RecordCard, { type RecordCardProps } from '@/pages/Crud/RecordCard'
export default function MobileCards(props: RecordCardProps<CityDto>) {
  return <RecordCard {...props} titleKey="names" subtitleKey="id" />
}
