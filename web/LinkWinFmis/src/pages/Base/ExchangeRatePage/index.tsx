import FinanceData from '@/components/FinanceData'
import { width } from './DesktopTable'
import { mobile } from './MobileCards'
export default function ExchangeRatePage() {
  return <FinanceData kind="ExchangeRate" width={width} mobile={mobile} />
}
