import { Tag } from 'antd'
import MultiLangText from '@shared/components/MultiLangText'
import type { ListColumn } from '@shared/components/DataList'
import type { FeeItemX } from '@/types/Finis/FeeItemX'
import styles from './index.module.css'
export function feeColumns(title: string): ListColumn<FeeItemX>[] {
  return [
    {
      key: 'feeItemId',
      title,
      width: 230,
      render: (r) => (
        <strong className={styles.name}>
          <MultiLangText
            value={r.feeItemNames ?? {}}
            empty={r.feeItemDisplayName || '#' + r.feeItemId}
          />
        </strong>
      )
    },
    {
      key: 'servItemId',
      title: '基础服务',
      width: 150,
      render: (r) =>
        r.servItemId ? (
          <MultiLangText
            value={r.servItemNames ?? {}}
            empty={r.servItemDisplayName || r.servItemCode || '#' + r.servItemId}
          />
        ) : (
          '未指定'
        )
    },
    {
      key: 'feeUnitId',
      title: '费用单位',
      width: 112,
      render: (r) => (
        <MultiLangText value={r.feeUnitNames ?? {}} empty={r.feeUnitDisplayName || '—'} />
      )
    },
    { key: 'suppType', title: '收费对象', width: 115, render: (r) => r.suppType || '—' },
    {
      key: 'usage',
      title: '用途',
      width: 140,
      render: (r) => (
        <>
          {r.isSale && <Tag color="blue">销售</Tag>}
          {r.isBuy && <Tag color="cyan">采购</Tag>}
          {!r.isSale && !r.isBuy && '—'}
        </>
      )
    },
    {
      key: 'isReimb',
      title: '实报实销',
      width: 95,
      render: (r) => (r.isReimb == null ? '—' : r.isReimb ? '是' : '否')
    },
    {
      key: 'feeItemIsActived',
      title: '费用状态',
      width: 105,
      render: (r) => (
        <Tag color={r.feeItemIsActived ? 'green' : 'default'}>
          {r.feeItemIsActived == null ? '不可用' : r.feeItemIsActived ? '启用' : '停用'}
        </Tag>
      )
    },
    { key: 'sortIndex', title: '排序', width: 78, render: (r) => r.sortIndex },
    { key: 'remark', title: '备注', width: 186, render: (r) => r.remark || '—' }
  ]
}
