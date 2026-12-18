import styles from '../OptionsPage.module.css'
import { Table } from 'antd'
import common from '../ResourcePage.module.css'
import type { OptionListProps, OptionType, OptionItem } from '../OptionsPage'
import type { ResourceFormDef } from '@/resources'
export default function DesktopTable({
  rows,
  actions,
  itemButton,
  empty,
  items,
  resource
}: OptionListProps & { items: boolean; resource: ResourceFormDef }) {
  return (
    <Table<OptionType | OptionItem>
      className={common.tableCells}
      rowKey="id"
      size="middle"
      pagination={false}
      dataSource={rows}
      scroll={{ x: items ? 840 : 900 }}
      locale={{ emptyText: empty }}
      columns={[
        ...resource.fields
          .filter((field) => field.name !== 'kindId')
          .map((field) => ({
            title: field.label,
            dataIndex: field.name,
            ellipsis: true,
            width: field.type === 'number' ? 76 : field.name.endsWith('Code') ? 116 : undefined
          })),
        {
          title: '操作',
          key: 'actions',
          fixed: 'right',
          align: 'center',
          width: items ? 100 : 160,
          render: (_, row) => (
            <div className={styles.actions}>
              {'kindCode' in row && itemButton(row)}
              {actions(row)}
            </div>
          )
        }
      ]}
    />
  )
}
