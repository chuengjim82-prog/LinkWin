import { columnWidths } from './DesktopTable'
import { cardHeader } from './MobileCards'
import { ResourcePage } from '@/components/Resource/ResourcePage'
import { feeUnits } from './feeUnitResource'

export default function FeeUnitsPage({ onChanged }: { onChanged: () => void }) {
  return (
    <ResourcePage
      columnWidths={columnWidths}
      cardHeader={cardHeader}
      resource={feeUnits}
      onChanged={onChanged}
    />
  )
}
