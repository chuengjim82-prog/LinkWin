import { Tag } from 'antd'
import MultiLangText from '@shared/components/MultiLangText'
import type { ListColumn } from '@shared/components/DataList'
import type { ServiceStatus } from '@/types/serviceStatus'
import type { StatusScope } from '@/types/orderStatus'
import { objects } from '../OrderStatusPage/options'
import styles from './index.module.css'

export function statusColumns(types: StatusScope[]): ListColumn<ServiceStatus>[] {
  return [
    {
      key: 'defStatusId',
      title: '业务状态',
      width: 185,
      render: (row) => (
        <Tag color={row.disColor || 'default'} className={styles.name}>
          <MultiLangText
            value={row.defStatusNames ?? {}}
            empty={row.defStatusDisplayName || row.statuss}
          />
        </Tag>
      )
    },
    { key: 'statuss', title: '状态码', width: 165, render: (row) => row.statuss ?? '—' },
    { key: 'statusi', title: '状态值', width: 85, render: (row) => row.statusi ?? '—' },
    {
      key: 'objectType',
      title: '操作对象',
      width: 100,
      render: (row) => objects.find((o) => o.value === row.objectType)?.label ?? '—'
    },
    {
      key: 'servTypeId',
      title: '业务子类',
      width: 120,
      render: (row) =>
        row.servTypeId == null
          ? '全部'
          : types.find((t) => t.id === row.servTypeId)?.displayName || '#' + row.servTypeId
    },
    {
      key: 'isActived',
      title: '启用',
      width: 80,
      render: (row) => (
        <Tag color={row.isActived ? 'green' : 'default'}>{row.isActived ? '启用' : '停用'}</Tag>
      )
    },
    { key: 'defStatusIndex', title: '排序', width: 76, render: (row) => row.defStatusIndex ?? '—' },
    { key: 'remark', title: '备注', width: 190, render: (row) => row.remark || '—' }
  ]
}
