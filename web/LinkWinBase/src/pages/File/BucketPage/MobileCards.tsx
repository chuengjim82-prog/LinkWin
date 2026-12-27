import type { Bucket } from '@/types/File/File'
import RecordCard, { type RecordCardProps } from '@/pages/Crud/RecordCard'

export default function MobileCards(props: RecordCardProps<Bucket>) {
  return <RecordCard {...props} titleKey="bucketName" subtitleKey="bucketKind" />
}
