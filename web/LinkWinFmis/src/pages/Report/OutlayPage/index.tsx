import DeskPage from '@/components/DeskPage'
import { columns } from './DesktopTable'
import { mobile } from './MobileCards'
export default function OutlayPage() {
  return <DeskPage kind="Outlay" resource="/report/outlay" columns={columns} mobile={mobile} />
}
