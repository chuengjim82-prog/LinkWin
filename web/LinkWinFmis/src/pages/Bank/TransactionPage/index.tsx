import DeskPage from '@/components/DeskPage'
import { columns } from './DesktopTable'
import { mobile } from './MobileCards'
export default function TransactionPage() {
  return (
    <DeskPage kind="Transaction" resource="/bank/transaction" columns={columns} mobile={mobile} />
  )
}
