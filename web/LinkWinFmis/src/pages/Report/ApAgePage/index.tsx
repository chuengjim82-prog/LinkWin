import DeskPage from '@/components/DeskPage'
import { columns } from './DesktopTable'
import { mobile } from './MobileCards'
export default function ApAgePage() {
  return <DeskPage kind="ApAge" resource="/report/ap-age" columns={columns} mobile={mobile} />
}
