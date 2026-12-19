import type { Key, ReactNode } from 'react'
import type { DataListLayoutProps } from '../DataListLayout'

export type ListRow = { id: string | number }
export type ListColumn<T> = {
  key: string
  title: string
  width?: number | undefined
  render: (row: T) => ReactNode
  fixed?: 'right' | 'left'
}
export type ListPage = {
  current: number
  size: number
  total: number
  compact?: boolean
  onChange: (page: number, size: number) => void
}
export type ListProps<T extends ListRow> = Pick<
  DataListLayoutProps,
  'filters' | 'toolbar' | 'loading' | 'interactionBlocked' | 'focusReturnRef' | 'tableViewportRef'
> & {
  dataSource: T[]
  columns: ListColumn<T>[]
  actions?: ((row: T, mobile: boolean) => ReactNode) | undefined
  actionWidth?: number
  stickyHeader?: boolean
  onSearch?: (keyword: string) => void
  onCreate?: () => void
  searchLabel?: string
  createDisabled?: boolean
  onEdit?: (row: T) => void
  onDelete?: (row: T) => void | Promise<void>

  tableWidth?: number
  selectedId?: T['id'] | null
  onSelect?: (id: T['id']) => void
  tree?:
    | {
        expanded: Key[]
        expand: (keys: Key[]) => void
        children: (row: T) => T[] | undefined
        groupTitle: (row: T) => string | undefined
      }
    | undefined
  empty?: ReactNode
  error?: string | null | undefined
  retry?: () => void
  page?: ListPage | undefined
  summary?: ReactNode
  cardTitle?: string
  cardContent?: ((row: T, actions: ReactNode) => ReactNode) | undefined
  cardLabel?: (row: T) => string
  cardClassName?: string | undefined
  resourceKey?: string
}
