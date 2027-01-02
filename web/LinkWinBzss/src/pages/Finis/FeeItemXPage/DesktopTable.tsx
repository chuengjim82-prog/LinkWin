import useLanguage from '@shared/i18n/useLanguage'
import { useServiceText } from '@/i18n/serviceLanguage'
import { Tag } from 'antd'
import MultiLangText from '@shared/components/MultiLangText'
import type { ListColumn } from '@shared/components/DataList'
import type { FeeItemX } from '@/types/Finis/FeeItemX'
import styles from './index.module.css'
export function useFeeColumns(): ListColumn<FeeItemX>[] {
  const { ui, reference } = useLanguage()
  const text = useServiceText()
  return [
    {
      key: 'feeItemId',
      title: text('Serv4ItemCost.feeItemId'),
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
      title: text('Serv4ItemCost.servItemId'),
      width: 150,
      render: (r) =>
        r.servItemId ? (
          <MultiLangText
            value={r.servItemNames ?? {}}
            empty={r.servItemDisplayName || r.servItemCode || '#' + r.servItemId}
          />
        ) : (
          ui('Fee.None')
        )
    },
    {
      key: 'feeUnitId',
      title: reference.text('FeeItem.feeUnitId'),
      width: 112,
      render: (r) => (
        <MultiLangText value={r.feeUnitNames ?? {}} empty={r.feeUnitDisplayName || '—'} />
      )
    },
    {
      key: 'suppType',
      title: reference.text('FeeItem.suppType'),
      width: 140,
      render: (r) => r.suppType || '—'
    },
    {
      key: 'usage',
      title: text('FeeItemX.Usage'),
      width: 195,
      render: (r) => (
        <>
          {r.isSale && <Tag color="blue">{ui('Fee.Sales')}</Tag>}
          {r.isBuy && <Tag color="cyan">{ui('Fee.Purchase')}</Tag>}
          {!r.isSale && !r.isBuy && '—'}
        </>
      )
    },
    {
      key: 'isReimb',
      title: reference.text('FeeItem.isReimb'),
      width: 148,
      render: (r) => (r.isReimb == null ? '—' : r.isReimb ? ui('Form.Yes') : ui('Form.No'))
    },
    {
      key: 'feeItemIsActived',
      title: text('FeeItemX.FeeStatus'),
      width: 132,
      render: (r) => (
        <Tag color={r.feeItemIsActived ? 'green' : 'default'}>
          {r.feeItemIsActived == null
            ? text('FeeItemX.Unavailable')
            : r.feeItemIsActived
              ? ui('Form.Enabled')
              : ui('Form.Disabled')}
        </Tag>
      )
    },
    {
      key: 'sortIndex',
      title: reference.text('FeeItem.sortIndex'),
      width: 78,
      render: (r) => r.sortIndex
    },
    {
      key: 'remark',
      title: reference.text('FeeItem.remark'),
      width: 186,
      render: (r) => r.remark || '—'
    }
  ]
}
