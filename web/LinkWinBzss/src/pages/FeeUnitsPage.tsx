import { ResourcePage } from './ResourcePage'
import { feeUnits } from './feeUnitResource'

export default function FeeUnitsPage({ onChanged }: { onChanged: () => void }) {
  return <ResourcePage resource={feeUnits} onChanged={onChanged} />
}
