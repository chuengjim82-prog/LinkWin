import type { ReactNode } from 'react'
import type { ListColumn } from '@shared/components/DataList'
import type { JobRow } from '@/types/Jobs/BgService'
export default function Mobile({
  row,
  fields,
  actions
}: {
  row: JobRow
  fields: ListColumn<JobRow>[]
  actions: ReactNode
}) {
  return (
    <div style={{ overflowWrap: 'anywhere' }}>
      <strong>#{row.id}</strong>
      {fields.map((field) => (
        <div key={field.key}>
          {field.title} · {field.render(row)}
        </div>
      ))}
      {actions}
    </div>
  )
}
