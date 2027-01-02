import { fieldLabel } from '@/i18n/seaFields'
import { seaText } from '@/i18n/seaText'
import { isSeaRow } from '@/types/Order/SeaOrder'
import type { Row } from './model'

export default function diff(r: Row) {
  try {
    const before: unknown = JSON.parse(String(r.BeforeJson))
    const after: unknown = JSON.parse(String(r.AfterJson))
    if (!isSeaRow(before) || !isSeaRow(after)) return seaText('Snapshot')
    return (
      <div>
        {Object.keys(after)
          .filter((k) => k !== 'UndoRequestId' && before[k] !== after[k])
          .map((k) => (
            <div key={k}>
              {fieldLabel(k) || k} {String(before[k] ?? '—')} → {String(after[k] ?? '—')}
            </div>
          ))}
      </div>
    )
  } catch {
    return seaText('Snapshot')
  }
}
