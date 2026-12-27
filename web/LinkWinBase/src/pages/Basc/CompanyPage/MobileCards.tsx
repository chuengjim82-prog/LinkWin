import type { CompanyDto } from '@/types/Basc/Company'
import RecordCard, { type RecordCardProps } from '@/pages/Crud/RecordCard'
export default function MobileCards(props: RecordCardProps<CompanyDto>) {
  return <RecordCard {...props} titleKey="nameLc" subtitleKey="nameEn" />
}
