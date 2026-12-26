import type { CompanyDto } from '@/types/bzss'
import RecordCard, { type RecordCardProps } from '../Crud/RecordCard'
export default function MobileCards(props: RecordCardProps<CompanyDto>) {
  return <RecordCard {...props} titleKey="nameLc" subtitleKey="nameEn" />
}
