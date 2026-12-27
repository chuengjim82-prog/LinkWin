import { useStatusLanguage } from './options'
import { Tag } from 'antd'
import MultiLangText from '@shared/components/MultiLangText'
import type { ListColumn } from '@shared/components/DataList'
import type { OrderStatus, StatusOptions } from '@/types/Base/Serv5Status'
import styles from './index.module.css'

export function useStatusColumns(options?: StatusOptions): ListColumn<OrderStatus>[] {
  const { ui, text, levels, objects, name, scopeName } = useStatusLanguage()
  return [
    {
      key: 'names',
      title: text('OrderStatus.Name'),
      width: 190,
      render: (r) => (
        <Tag className={styles.name} color={r.disColor || 'default'}>
          <MultiLangText value={r.names} empty={r.displayName || r.statuss} />
        </Tag>
      )
    },
    { key: 'statuss', title: text('OrderStatus.Code'), width: 210, render: (r) => r.statuss },
    {
      key: 'statusi',
      title: text('OrderStatus.Value'),
      width: 85,
      render: (r) => r.statusi ?? '—'
    },
    {
      key: 'statusLevel',
      title: text('OrderStatus.Level'),
      render: (r) => levels.find((x) => x.value === r.statusLevel)?.label ?? r.statusLevel
    },
    {
      key: 'objectType',
      title: text('OrderStatus.Object'),
      width: 105,
      render: (r) => objects.find((x) => x.value === r.objectType)?.label ?? r.objectType
    },
    {
      key: 'servKindId',
      title: text('OrderStatus.Kind'),
      render: (r) => scopeName(options?.kinds ?? [], r.servKindId)
    },
    {
      key: 'servTypeId',
      title: text('OrderStatus.Type'),
      render: (r) => scopeName(options?.types ?? [], r.servTypeId)
    },
    {
      key: 'servItemId',
      title: text('OrderStatus.Service'),
      width: 130,
      render: (r) =>
        r.servItemId ? scopeName(options?.items ?? [], r.servItemId) : text('OrderStatus.General')
    },
    {
      key: 'parentId',
      title: text('OrderStatus.Parent'),
      render: (r) => {
        const parent = options?.statuses.find((s) => s.id === r.parentId)
        return name(parent?.names, parent?.displayName || String(r.parentId || '—'))
      }
    },
    { key: 'nxStatusiY', title: text('OrderStatus.NextY'), render: (r) => r.nxStatusiY || '—' },
    { key: 'nxStatusiN', title: text('OrderStatus.NextN'), render: (r) => r.nxStatusiN || '—' },
    {
      key: 'canCancel',
      title: text('OrderStatus.CanCancel'),
      render: (r) => (r.canCancel ? ui('Form.Yes') : ui('Form.No'))
    },
    { key: 'sortIndex', title: text('OrderStatus.Sort'), width: 72, render: (r) => r.sortIndex },
    {
      key: 'isVisibled',
      title: text('OrderStatus.Visible'),
      width: 72,
      render: (r) => (r.isVisibled ? ui('Form.Yes') : ui('Form.No'))
    },
    {
      key: 'isFinished',
      title: text('OrderStatus.Finished'),
      width: 100,
      render: (r) => (r.isFinished ? ui('Form.Yes') : ui('Form.No'))
    },
    {
      key: 'isActived',
      title: ui('Button.Enable'),
      width: 72,
      render: (r) => (r.isActived ? ui('Form.Yes') : ui('Form.No'))
    },
    { key: 'remark', title: text('OrderStatus.Remark'), render: (r) => r.remark }
  ]
}
