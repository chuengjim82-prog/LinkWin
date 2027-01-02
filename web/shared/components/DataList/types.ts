import type { SearchHandler } from '../SearchBar'
import type { Key, ReactNode } from 'react'
import type { DataListLayoutProps } from '../DataListLayout'

export type ListRow = { id: string | number }
export type MobileFeedOptions = {
  resetKey: Key
  total: number
  onRefresh: () => void
  onLoadMore: () => void
}
export type ListColumn<T> = {
  key: string
  title: string
  header?: ReactNode
  align?: 'left' | 'center' | 'right' | undefined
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
  | 'filters'
  | 'controlsClassName'
  | 'toolbar'
  | 'loading'
  | 'interactionBlocked'
  | 'focusReturnRef'
  | 'tableViewportRef'
> & {
  dataSource: T[]
  /** 手机端传入累计已加载的行，桌面仍按 page 分页。 */
  mobileFeed?: MobileFeedOptions
  columns: ListColumn<T>[]
  selectionColumn?: {
    header: ReactNode
    render: (row: T) => ReactNode
    width: number
  }
  actions?: ((row: T, mobile: boolean) => ReactNode) | undefined
  /** 在桌面表格的操作列标题和内置列设置之后显示。 */
  actionHeaderExtra?: ReactNode
  actionWidth?: number
  fixedActionWidth?: boolean
  stickyHeader?: boolean
  scrollListOnly?: boolean
  defaultKeyword?: string
  onSearch?: SearchHandler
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
        expandColumnKey?: string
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
  /** 指定稳定的资源名，启用普通桌面列表操作列上的显示设置。 */
  resourceKey?: string
  /** 自带列设置或导出的列表可关闭内置设置。 */
  columnSettings?: boolean
}
