import Operations from '@/components/Operations'
import { columns } from './DesktopTable'
import { mobile } from './MobileCards'
export default function InventoryPage() {
  return <Operations kind="Inventory" path="inventory" columns={columns} mobile={mobile} />
}
