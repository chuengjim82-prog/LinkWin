import { Tag } from 'antd'
import MultiLangText from '@shared/components/MultiLangText'
import type { ListColumn } from '@shared/components/DataList'
import type { OrderStatus, StatusOptions, StatusScope } from '@/types/orderStatus'
import { levels, objects } from './options'
import styles from './index.module.css'
function scopeName(items: StatusScope[], id: number | null) {
  if (!id) return '全部'
  const item = items.find((x) => x.id === id)
  return item?.displayName || item?.code || '#' + id
}

export function statusColumns(options?: StatusOptions): ListColumn<OrderStatus>[] {
  return [
    {
      key: 'names',
      title: '状态名称',
      width: 190,
      render: (r) => (
        <Tag className={styles.name} color={r.disColor || 'default'}>
          <MultiLangText value={r.names} empty={r.displayName || r.statuss} />
        </Tag>
      )
    },
    { key: 'statuss', title: '状态码', width: 210, render: (r) => r.statuss },
    { key: 'statusi', title: '状态值', width: 85, render: (r) => r.statusi ?? '—' },
    {
      key: 'statusLevel',
      title: '状态层级',
      render: (r) => levels.find((x) => x.value === r.statusLevel)?.label ?? r.statusLevel
    },
    {
      key: 'objectType',
      title: '操作对象',
      width: 105,
      render: (r) => objects.find((x) => x.value === r.objectType)?.label ?? r.objectType
    },
    {
      key: 'servKindId',
      title: '业务类型',
      render: (r) => scopeName(options?.kinds ?? [], r.servKindId)
    },
    {
      key: 'servTypeId',
      title: '业务子类',
      render: (r) => scopeName(options?.types ?? [], r.servTypeId)
    },
    {
      key: 'parentId',
      title: '上级状态',
      render: (r) =>
        options?.statuses.find((s) => s.id === r.parentId)?.displayName || r.parentId || '—'
    },
    { key: 'nxStatusiY', title: '下一状态 Y', render: (r) => r.nxStatusiY || '—' },
    { key: 'nxStatusiN', title: '下一状态 N', render: (r) => r.nxStatusiN || '—' },
    { key: 'canCancel', title: '可否取消', render: (r) => (r.canCancel ? '是' : '否') },
    { key: 'sortIndex', title: '排序', width: 72, render: (r) => r.sortIndex },
    { key: 'isVisibled', title: '显示', width: 72, render: (r) => (r.isVisibled ? '是' : '否') },
    {
      key: 'isFinished',
      title: '结束状态',
      width: 100,
      render: (r) => (r.isFinished ? '是' : '否')
    },
    { key: 'isActived', title: '启用', width: 72, render: (r) => (r.isActived ? '是' : '否') },
    { key: 'remark', title: '备注', render: (r) => r.remark }
  ]
}
