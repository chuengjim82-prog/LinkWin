import type { ReactNode } from 'react'
import type { Row } from './index'

export default function MobileCards({ row, actions }: { row: Row; actions: ReactNode }) {
  return <>
    <strong>{row.name}</strong>
    <div>ID {row.id}</div>
    {actions}
  </>
}
