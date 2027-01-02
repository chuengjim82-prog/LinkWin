import FinanceData from '@/components/FinanceData'
import { width } from './DesktopTable'
import { mobile } from './MobileCards'
export default function FundItemPage() {
  return <FinanceData kind="FundItem" width={width} mobile={mobile} />
}
