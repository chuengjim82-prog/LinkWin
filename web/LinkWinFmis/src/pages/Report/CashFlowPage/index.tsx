import DeskPage from '@/components/DeskPage'
import { columns } from './DesktopTable'
import { mobile } from './MobileCards'
export default function CashFlowPage() {
  return <DeskPage kind="CashFlow" resource="/report/cash-flow" columns={columns} mobile={mobile} />
}
