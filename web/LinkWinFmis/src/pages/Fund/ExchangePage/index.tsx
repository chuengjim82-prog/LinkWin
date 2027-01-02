import Operations from '@/components/Operations'
import { columns } from './DesktopTable'
import { mobile } from './MobileCards'
export default function ExchangePage() {
  return <Operations kind="Exchange" path="exchange" columns={columns} mobile={mobile} />
}
