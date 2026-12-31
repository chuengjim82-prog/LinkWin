import { useState, type Key } from 'react'
import { Table, type TableProps } from 'antd'
import styles from './index.module.css'

type Props<T extends object, K extends Key> = Omit<TableProps<T>, 'rowKey' | 'onRow'> & {
  rowKey: (row: T) => K
  selectedId?: K | null | undefined
  onSelectId?: ((id: K) => void) | undefined
  initialId?: K | undefined
}

export default function SelectableTable<T extends object, K extends Key>({
  rowKey,
  selectedId,
  onSelectId,
  initialId,
  ...props
}: Props<T, K>) {
  const [current, setCurrent] = useState(initialId)
  const active = onSelectId ? selectedId : (selectedId ?? current)
  return (
    <Table<T>
      {...props}
      rowKey={rowKey}
      onRow={(row) => {
        const id = rowKey(row)
        return {
          'aria-selected': id === active,
          className: id === active ? styles.selectedRow : '',
          onClick: (event) => {
            const target = event.target
            if (!(target instanceof Element) || target.closest('tr') !== event.currentTarget) return
            if (
              target.closest(
                'button, a, input, label, select, textarea, [contenteditable], [role="button"], .ant-select, .ant-picker'
              )
            )
              return
            if (window.getSelection()?.isCollapsed === false) return
            if (onSelectId) onSelectId(id)
            else setCurrent(id)
          }
        }
      }}
    />
  )
}
