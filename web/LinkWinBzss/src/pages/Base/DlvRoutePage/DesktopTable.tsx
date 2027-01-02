import { Tag } from 'antd'
import type { ListColumn } from '@shared/components/DataList'
import MultiLangText from '@shared/components/MultiLangText'
import useLanguage from '@shared/i18n/useLanguage'
import type { DlvStation } from '@/types/Base/DlvStation'
import type { DlvRoute } from '@/types/Base/DlvRoute'

export function useRouteColumns(
  countries: { value: number; label: string }[]
): ListColumn<DlvRoute>[] {
  const {
    reference: { text },
    ui
  } = useLanguage()
  return [
    {
      key: 'code',
      title: text('DlvRoute.code'),
      width: 110,
      render: (row) => <bdi>{row.code}</bdi>
    },
    {
      key: 'names',
      title: text('DlvRoute.names'),
      width: 200,
      render: (row) => (
        <MultiLangText value={row.names} mode="subtitle" empty={row.displayName || row.code} />
      )
    },
    {
      key: 'podPortId',
      title: text('DlvRoute.podPortId'),
      width: 145,
      render: (row) => <MultiLangText value={row.podPortNames} empty={row.podPortCode || '—'} />
    },
    {
      key: 'destCityId',
      title: text('DlvRoute.destCityId'),
      width: 140,
      render: (row) => <MultiLangText value={row.destCityNames} empty="—" />
    },
    {
      key: 'countryId',
      title: text('DlvRoute.countryId'),
      width: 208,
      render: (row) =>
        countries.find((x) => x.value === row.countryId)?.label ?? text('Country.Unavailable')
    },
    {
      key: 'sortIndex',
      title: text('DlvRoute.sortIndex'),
      width: 85,
      render: (row) => row.sortIndex
    },
    {
      key: 'isActived',
      title: text('DlvRoute.isActived'),
      width: 105,
      render: (row) => (
        <Tag color={row.isActived ? 'success' : 'default'}>
          {ui(row.isActived ? 'Form.Enabled' : 'Form.Disabled')}
        </Tag>
      )
    },
    {
      key: 'remark',
      title: text('DlvRoute.remark'),
      width: 220,
      render: (row) => row.remark || '—'
    }
  ]
}

export function useStationColumns(): ListColumn<DlvStation>[] {
  const {
    reference: { text },
    ui
  } = useLanguage()
  return [
    {
      key: 'dlvRouteId',
      title: text('DlvStation.dlvRouteId'),
      width: 222,
      render: ({ route, dlvRouteId }) =>
        route ? (
          <>
            {route.code && (
              <>
                <bdi>{route.code}</bdi> ·{' '}
              </>
            )}
            <MultiLangText value={route.names} empty={route.displayName} />
          </>
        ) : (
          '#' + dlvRouteId
        )
    },
    {
      key: 'cityNames',
      title: text('CityStation.cityId'),
      width: 145,
      render: ({ station }) => <MultiLangText value={station?.cityNames ?? {}} />
    },
    {
      key: 'cityStationId',
      title: text('DlvStation.cityStationId'),
      width: 183,
      render: ({ station, cityStationId }) =>
        station ? (
          <MultiLangText value={station.names} mode="subtitle" empty={station.displayName} />
        ) : (
          '#' + cityStationId
        )
    },
    {
      key: 'sortIndex',
      title: text('DlvStation.sortIndex'),
      width: 85,
      render: (row) => row.sortIndex
    },
    {
      key: 'isActived',
      title: text('DlvStation.isActived'),
      width: 100,
      render: (row) => (
        <Tag color={row.isActived ? 'success' : 'default'}>
          {ui(row.isActived ? 'Form.Enabled' : 'Form.Disabled')}
        </Tag>
      )
    },
    {
      key: 'remark',
      title: text('DlvStation.remark'),
      width: 210,
      render: (row) => row.remark || '—'
    }
  ]
}
