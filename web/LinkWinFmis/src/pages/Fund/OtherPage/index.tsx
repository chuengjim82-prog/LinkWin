import Operations from '@/components/Operations'
import { columns } from './DesktopTable'
import { mobile } from './MobileCards'
export default function OtherPage() {
  return <Operations kind="Other" path="other" columns={columns} mobile={mobile} />
}
