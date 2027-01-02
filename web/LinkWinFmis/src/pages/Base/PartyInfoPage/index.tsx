import FinanceData from '@/components/FinanceData'
import { width } from './DesktopTable'
import { mobile } from './MobileCards'
export default function PartyInfoPage() {
  return <FinanceData kind="PartyInfo" width={width} mobile={mobile} />
}
