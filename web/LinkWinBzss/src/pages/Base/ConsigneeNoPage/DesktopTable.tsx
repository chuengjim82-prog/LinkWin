import type { ReactNode } from 'react'
import { Tag } from 'antd'
import type { ListColumn } from '@shared/components/DataList'
import useLanguage from '@shared/i18n/useLanguage'
import type { Row } from './types'

export function useColumns(letter: (row: Row) => ReactNode): ListColumn<Row>[] {
  const {
    ui,
    reference: { text }
  } = useLanguage()
  return [
    {
      key: 'authzNo',
      title: text('ConsigneeNo.AuthzNo'),
      width: 155,
      render: (r) => <bdi>{r.authzNo}</bdi>
    },
    {
      key: 'consigneeName',
      title: text('ConsigneeNo.Consignee'),
      width: 190,
      render: (r) => r.consigneeName || '—'
    },
    {
      key: 'custPortName',
      title: text('ConsigneeNo.CustPort'),
      width: 165,
      render: (r) => r.custPortName || '—'
    },
    {
      key: 'begDate',
      title: text('ConsigneeNo.BegDate'),
      width: 120,
      render: (r) => r.begDate?.slice(0, 10)
    },
    {
      key: 'endDate',
      title: text('ConsigneeNo.ValidUntil'),
      width: 120,
      render: (r) => r.endDate?.slice(0, 10)
    },
    {
      key: 'authzTypes',
      title: text('ConsigneeNo.AuthzType'),
      width: 150,
      render: (r) => r.authzTypes
    },
    {
      key: 'authzExps',
      title: text('ConsigneeNo.AuthzExp'),
      width: 130,
      render: (r) => r.authzExps
    },
    {
      key: 'isActived',
      title: ui('Button.Enable'),
      width: 100,
      render: (r) => (
        <Tag color={r.isActived ? 'green' : undefined}>
          {ui(r.isActived ? 'Form.Enabled' : 'Form.Disabled')}
        </Tag>
      )
    },
    { key: 'remark', title: text('ConsigneeNo.Remark'), width: 160, render: (r) => r.remark },
    { key: 'letter', title: text('ConsigneeNo.Letter'), width: 220, render: letter }
  ]
}
