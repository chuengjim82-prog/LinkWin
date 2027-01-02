import DeskPage from '@/components/DeskPage'
import { columns } from './DesktopTable'
import { mobile } from './MobileCards'
export default function EmployeeAdvancePage() {
  return (
    <DeskPage
      kind="EmployeeAdvance"
      resource="/pays/employee-advance"
      columns={columns}
      mobile={mobile}
    />
  )
}
