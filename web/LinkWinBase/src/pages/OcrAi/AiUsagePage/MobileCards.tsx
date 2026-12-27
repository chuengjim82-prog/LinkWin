import RecordCard, { type RecordCardProps } from '@/pages/Crud/RecordCard'
import type { AiUsage } from '@/types/OcrAi/AiUsage'
export default function MobileCards(props: RecordCardProps<AiUsage>) {
  return <RecordCard {...props} titleKey="modelName" subtitleKey="totalAmount" />
}
