import DeskPage from '@/components/DeskPage'
import { columns } from './DesktopTable'
import { mobile } from './MobileCards'
export default function MarginPage() {
  return <DeskPage kind="Margin" resource="/report/margin" columns={columns} mobile={mobile} />
}
