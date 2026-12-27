import RecordCard, { type RecordCardProps } from '@/pages/Crud/RecordCard'
import type { AiModelPrice } from '@/types/OcrAi/AiModelPrice'
export default function MobileCards(props: RecordCardProps<AiModelPrice>) {
  return <RecordCard {...props} titleKey="modelName" subtitleKey="maxInputTokens" />
}
