import type { CityDto } from '@/types/bzss'
import RecordCard, { type RecordCardProps } from '../Crud/RecordCard'
export default function MobileCards(props: RecordCardProps<CityDto>) {
  return <RecordCard {...props} titleKey="names" subtitleKey="nameLc" />
}
