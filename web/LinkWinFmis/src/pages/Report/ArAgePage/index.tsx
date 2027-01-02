import DeskPage from '@/components/DeskPage'
import { columns } from './DesktopTable'
import { mobile } from './MobileCards'
export default function ArAgePage() {
  return <DeskPage kind="ArAge" resource="/report/ar-age" columns={columns} mobile={mobile} />
}
