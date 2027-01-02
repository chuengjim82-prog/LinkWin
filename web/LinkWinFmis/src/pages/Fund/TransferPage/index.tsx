import Operations from '@/components/Operations'
import { columns } from './DesktopTable'
import { mobile } from './MobileCards'
export default function TransferPage() {
  return <Operations kind="Transfer" path="transfer" columns={columns} mobile={mobile} />
}
