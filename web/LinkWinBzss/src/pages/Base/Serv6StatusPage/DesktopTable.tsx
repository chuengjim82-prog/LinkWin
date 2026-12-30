import { useStatusLanguage } from './options'
import { Tag } from 'antd'
import MultiLangText from '@shared/components/MultiLangText'
import type { ListColumn } from '@shared/components/DataList'
import type { Serv6Status, StatusOptions } from '@/types/Base/Serv6Status'
import styles from './index.module.css'

export function useStatusColumns(options?: StatusOptions): ListColumn<Serv6Status>[] {
  const { ui, text, levels, objects, name, scopeName } = useStatusLanguage()
  return [
    {
      key: 'names',
      title: text('Serv6Status.Name'),
      width: 190,
      render: (r) => (
        <Tag className={styles.name} color={r.disColor || 'default'}>
          <MultiLangText value={r.names} empty={r.displayName || r.statuss} />
        </Tag>
      )
    },
    { key: 'statuss', title: text('Serv6Status.Code'), width: 210, render: (r) => r.statuss },
    {
      key: 'statusi',
      title: text('Serv6Status.Value'),
      width: 85,
      render: (r) => r.statusi ?? '—'
    },
    {
      key: 'statusLevel',
      title: text('Serv6Status.Level'),
      render: (r) => levels.find((x) => x.value === r.statusLevel)?.label ?? r.statusLevel
    },
    {
      key: 'objectType',
      title: text('Serv6Status.Object'),
      width: 105,
      render: (r) => objects.find((x) => x.value === r.objectType)?.label ?? r.objectType
    },
    {
      key: 'servKindId',
      title: text('Serv6Status.Kind'),
      render: (r) => scopeName(options?.kinds ?? [], r.servKindId)
    },
    {
      key: 'servTypeId',
      title: text('Serv6Status.Type'),
      render: (r) => scopeName(options?.types ?? [], r.servTypeId)
    },
    {
      key: 'servItemId',
      title: text('Serv6Status.Service'),
      width: 130,
      render: (r) =>
        r.servItemId ? scopeName(options?.items ?? [], r.servItemId) : text('Serv6Status.General')
    },
    {
      key: 'parentId',
      title: text('Serv6Status.Parent'),
      render: (r) => {
        const parent = options?.statuses.find((s) => s.id === r.parentId)
        return name(parent?.names, parent?.displayName || String(r.parentId || '—'))
      }
    },
    { key: 'nxStatusiY', title: text('Serv6Status.NextY'), render: (r) => r.nxStatusiY || '—' },
    { key: 'nxStatusiN', title: text('Serv6Status.NextN'), render: (r) => r.nxStatusiN || '—' },
    {
      key: 'canCancel',
      title: text('Serv6Status.CanCancel'),
      render: (r) => (r.canCancel ? ui('Form.Yes') : ui('Form.No'))
    },
    { key: 'sortIndex', title: text('Serv6Status.Sort'), width: 72, render: (r) => r.sortIndex },
    {
      key: 'isVisibled',
      title: text('Serv6Status.Visible'),
      width: 72,
      render: (r) => (r.isVisibled ? ui('Form.Yes') : ui('Form.No'))
    },
    {
      key: 'isFinished',
      title: text('Serv6Status.Finished'),
      width: 100,
      render: (r) => (r.isFinished ? ui('Form.Yes') : ui('Form.No'))
    },
    {
      key: 'isActived',
      title: ui('Button.Enable'),
      width: 72,
      render: (r) => (r.isActived ? ui('Form.Yes') : ui('Form.No'))
    },
    { key: 'remark', title: text('Serv6Status.Remark'), render: (r) => r.remark }
  ]
}
