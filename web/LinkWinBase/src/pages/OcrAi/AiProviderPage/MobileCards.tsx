import RecordCard, { type RecordCardProps } from '@/pages/Crud/RecordCard'
import type { AiProvider } from '@/types/OcrAi/AiProvider'
export default function MobileCards(props: RecordCardProps<AiProvider>) {
  return <RecordCard {...props} titleKey="code" subtitleKey="isEnabled" />
}
