import DeskPage from '@/components/DeskPage'
import { columns } from './DesktopTable'
import { mobile } from './MobileCards'
export default function ReconcilePage() {
  return <DeskPage kind="Reconcile" resource="/bank/reconcile" columns={columns} mobile={mobile} />
}
