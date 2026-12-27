import type { FileRow } from '@/types/File/File'
import RecordCard, { type RecordCardProps } from '@/pages/Crud/RecordCard'

export default function MobileCards(props: RecordCardProps<FileRow>) {
  return <RecordCard {...props} titleKey="fileNameO" subtitleKey="fileSize" />
}
