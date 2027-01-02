import Operations from '@/components/Operations'
import { columns } from './DesktopTable'
import { mobile } from './MobileCards'
export default function JournalPage() {
  return <Operations kind="Journal" path="journal" columns={columns} mobile={mobile} />
}
