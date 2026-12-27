import RecordCard, { type RecordCardProps } from '@/pages/Crud/RecordCard'
import type { AiModel } from '@/types/OcrAi/AiModel'
export default function MobileCards(props: RecordCardProps<AiModel>) {
  return <RecordCard {...props} titleKey="modelName" subtitleKey="isEnabled" />
}
