import RecordCard, { type RecordCardProps } from '@/pages/Crud/RecordCard'
import type { Profile } from '@/types/OcrAi/Profile'
export default function MobileCards(props: RecordCardProps<Profile>) {
  return <RecordCard {...props} titleKey="zh" subtitleKey="isActive" />
}
