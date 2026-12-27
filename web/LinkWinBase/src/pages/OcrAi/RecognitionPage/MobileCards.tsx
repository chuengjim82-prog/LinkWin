import RecordCard, { type RecordCardProps } from '@/pages/Crud/RecordCard'
import type { Recognition } from '@/types/OcrAi/Recognition'
export default function MobileCards(props: RecordCardProps<Recognition>) {
  return <RecordCard {...props} titleKey="id" subtitleKey="statusi" />
}
