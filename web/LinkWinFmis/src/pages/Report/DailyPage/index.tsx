import DeskPage from '@/components/DeskPage'
import { columns } from './DesktopTable'
import { mobile } from './MobileCards'
export default function DailyPage() {
  return <DeskPage kind="Daily" resource="/report/daily" columns={columns} mobile={mobile} />
}
