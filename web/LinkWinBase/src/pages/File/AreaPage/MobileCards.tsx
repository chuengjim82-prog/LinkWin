import type { FileArea } from '@/types/file'
import RecordCard, { type RecordCardProps } from '@/pages/Crud/RecordCard'

export default function MobileCards(props: RecordCardProps<FileArea>) {
  return <RecordCard {...props} titleKey="areaName" subtitleKey="bucketName" />
}
