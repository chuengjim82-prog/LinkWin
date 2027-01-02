import DeskPage from '@/components/DeskPage'
import { columns } from './DesktopTable'
import { mobile } from './MobileCards'
export default function RecWriteOffPage() {
  return (
    <DeskPage kind="RecWriteOff" resource="/recs/rec-write-off" columns={columns} mobile={mobile} />
  )
}
