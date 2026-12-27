import { Tag } from 'antd'
import type { ListColumn } from '@shared/components/DataList'
import MultiLangText from '@shared/components/MultiLangText'
import useLanguage from '@shared/i18n/useLanguage'
import type { CustPort } from '@/types/Base/CustPort'

export function usePortColumns(
  countries: { value: number; label: string }[],
  types: { value: string; label: string }[]
): ListColumn<CustPort>[] {
  const {
    reference: { text },
    ui
  } = useLanguage()
  return [
    { key: 'num', title: text('CustPort.num'), width: 92, render: (row) => row.num },
    {
      key: 'code',
      title: text('CustPort.code'),
      width: 120,
      render: (row) => <bdi>{row.code}</bdi>
    },
    {
      key: 'names',
      title: text('CustPort.names'),
      width: 240,
      render: (row) => (
        <MultiLangText value={row.names} mode="subtitle" empty={row.displayName || row.code} />
      )
    },
    {
      key: 'portType',
      title: text('CustPort.portType'),
      width: 150,
      render: (row) => types.find((x) => x.value === row.portType)?.label ?? row.portType
    },
    {
      key: 'countryId',
      title: text('CustPort.countryId'),
      width: 220,
      render: (row) =>
        countries.find((x) => x.value === row.countryId)?.label ?? text('Country.Unavailable')
    },
    {
      key: 'sortIndex',
      title: text('CustPort.sortIndex'),
      width: 100,
      render: (row) => row.sortIndex
    },
    {
      key: 'isActived',
      title: text('CustPort.isActived'),
      width: 105,
      render: (row) => (
        <Tag color={row.isActived ? 'success' : 'default'}>
          {ui(row.isActived ? 'Form.Enabled' : 'Form.Disabled')}
        </Tag>
      )
    },
    {
      key: 'contact',
      title: text('CustPort.contact'),
      width: 145,
      render: (row) => row.contact || '—'
    },
    {
      key: 'phone',
      title: text('CustPort.phone'),
      width: 160,
      render: (row) => <bdi>{row.phone || '—'}</bdi>
    },
    {
      key: 'address',
      title: text('CustPort.address'),
      width: 230,
      render: (row) => row.address || '—'
    },
    {
      key: 'remark',
      title: text('CustPort.remark'),
      width: 220,
      render: (row) => row.remark || '—'
    }
  ]
}
