import { useStatusLanguage } from '../OrderStatusPage/options'
import { Tag } from 'antd'
import MultiLangText from '@shared/components/MultiLangText'
import type { ListColumn } from '@shared/components/DataList'
import type { ServiceStatus } from '@/types/serviceStatus'
import type { StatusScope } from '@/types/orderStatus'
import styles from './index.module.css'

export function useStatusColumns(types: StatusScope[]): ListColumn<ServiceStatus>[] {
  const { ui, text, objects, scopeName } = useStatusLanguage()
  return [
    {
      key: 'defStatusId',
      title: text('ServiceStatus.Business'),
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
    {
      key: 'statuss',
      title: text('OrderStatus.Code'),
      width: 165,
      render: (row) => row.statuss ?? '—'
    },
    {
      key: 'statusi',
      title: text('OrderStatus.Value'),
      width: 85,
      render: (row) => row.statusi ?? '—'
    },
    {
      key: 'objectType',
      title: text('OrderStatus.Object'),
      width: 100,
      render: (row) => objects.find((o) => o.value === row.objectType)?.label ?? '—'
    },
    {
      key: 'servTypeId',
      title: text('OrderStatus.Type'),
      width: 120,
      render: (row) => scopeName(types, row.servTypeId)
    },
    {
      key: 'isActived',
      title: ui('Button.Enable'),
      width: 80,
      render: (row) => (
        <Tag color={row.isActived ? 'green' : 'default'}>
          {row.isActived ? ui('Button.Enable') : ui('Button.Disable')}
        </Tag>
      )
    },
    {
      key: 'defStatusIndex',
      title: text('OrderStatus.Sort'),
      width: 76,
      render: (row) => row.defStatusIndex ?? '—'
    },
    {
      key: 'remark',
      title: text('OrderStatus.Remark'),
      width: 190,
      render: (row) => row.remark || '—'
    }
  ]
}
