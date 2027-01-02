import FinanceData from '@/components/FinanceData'
import { width } from './DesktopTable'
import { mobile } from './MobileCards'
export default function CompanyPage() {
  return <FinanceData kind="Company" width={width} mobile={mobile} />
}
