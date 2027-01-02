import { Tag } from 'antd'
import type { ListColumn } from '@shared/components/DataList'
import MultiLangText from '@shared/components/MultiLangText'
import useLanguage from '@shared/i18n/useLanguage'
import type { PodPort } from '@/types/Base/PodPort'

export function usePortColumns(
  countries: { value: number; label: string }[]
): ListColumn<PodPort>[] {
  const {
    reference: { text },
    ui
  } = useLanguage()
  return [
    {
      key: 'code',
      title: text('PodPort.code'),
      width: 120,
      render: (row) => <bdi>{row.code}</bdi>
    },
    {
      key: 'names',
      title: text('PodPort.names'),
      width: 240,
      render: (row) => (
        <MultiLangText value={row.names} mode="subtitle" empty={row.displayName || row.code} />
      )
    },
    {
      key: 'countryId',
      title: text('PodPort.countryId'),
      width: 220,
      render: (row) =>
        countries.find((x) => x.value === row.countryId)?.label ?? text('Country.Unavailable')
    },
    {
      key: 'cityId',
      title: text('PodPort.cityId'),
      width: 160,
      render: (row) => <MultiLangText value={row.cityNames} empty="—" />
    },
    {
      key: 'sortIndex',
      title: text('PodPort.sortIndex'),
      width: 100,
      render: (row) => row.sortIndex
    },
    {
      key: 'isActived',
      title: text('PodPort.isActived'),
      width: 105,
      render: (row) => (
        <Tag color={row.isActived ? 'success' : 'default'}>
          {ui(row.isActived ? 'Form.Enabled' : 'Form.Disabled')}
        </Tag>
      )
    },
    {
      key: 'contact',
      title: text('PodPort.contact'),
      width: 145,
      render: (row) => row.contact || '—'
    },
    {
      key: 'phone',
      title: text('PodPort.phone'),
      width: 160,
      render: (row) => <bdi>{row.phone || '—'}</bdi>
    },
    {
      key: 'address',
      title: text('PodPort.address'),
      width: 230,
      render: (row) => row.address || '—'
    },
    {
      key: 'remark',
      title: text('PodPort.remark'),
      width: 220,
      render: (row) => row.remark || '—'
    }
  ]
}
