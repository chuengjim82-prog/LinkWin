import { useState } from 'react'
import { Tabs } from 'antd'
import useLanguage from '@shared/i18n/useLanguage'
import { useListState } from '@shared/hooks/ListHistory'
import { dlvRoutePath, deleteDlvRoute } from '@/api/Base/DlvRoute'
import { dlvStationPath, deleteDlvStation } from '@/api/Base/DlvStation'
import { useCountries } from '@/components/CountrySelect'
import { useRouteColumns, useStationColumns } from './DesktopTable'
import MobileCards, { StationCard } from './MobileCards'
import DeliveryList from './DeliveryList'
import Editor from './Editor'
import StationEditor from './StationEditor'
import { useDeliveryOptions } from './useDeliveryOptions'
import styles from './index.module.css'

function Routes({ onChanged }: { onChanged: () => void }) {
  const {
    reference: { text }
  } = useLanguage()
  const countries = useCountries(true, { showCode3: false })
  const columns = useRouteColumns(countries.options ?? [])
  return (
    <DeliveryList
      path={dlvRoutePath}
      title={text('DlvRoute.Title')}
      filterKey="countryId"
      filterLabel={text('DlvRoute.countryId')}
      placeholder={text('DlvRoute.AllCountries')}
      lookup={countries}
      columns={columns}
      card={(row, actions) => <MobileCards row={row} columns={columns} actions={actions} />}
      remove={deleteDlvRoute}
      onChanged={onChanged}
      editor={(props, countryId) => (
        <Editor {...props} countries={countries} defaultCountry={countryId} />
      )}
    />
  )
}

function Stations({ revision }: { revision: number }) {
  const {
    reference: { text }
  } = useLanguage()
  const routes = useDeliveryOptions({ kind: 'routes', revision })
  const columns = useStationColumns()
  return (
    <DeliveryList
      path={dlvStationPath}
      title={text('DlvStation.Title')}
      filterKey="dlvRouteId"
      filterLabel={text('DlvStation.dlvRouteId')}
      placeholder={text('DlvStation.AllRoutes')}
      lookup={routes}
      columns={columns}
      revision={revision}
      card={(row, actions) => <StationCard row={row} columns={columns} actions={actions} />}
      remove={deleteDlvStation}
      editor={(props, routeId) => (
        <StationEditor {...props} routes={routes.options ?? []} defaultRoute={routeId} />
      )}
    />
  )
}

export default function DlvRoutePage() {
  const {
    reference: { text }
  } = useLanguage()
  const [revision, setRevision] = useState(0)
  const [tab, setTab] = useListState('dlv-route:tab', 'routes')
  return (
    <Tabs
      className={styles.tabs}
      activeKey={tab}
      onChange={setTab}
      tabBarGutter={0}
      items={[
        {
          key: 'routes',
          label: text('DlvRoute.Title'),
          children: <Routes onChanged={() => setRevision((n) => n + 1)} />
        },
        {
          key: 'stations',
          label: text('DlvStation.Title'),
          children: <Stations revision={revision} />
        }
      ]}
    />
  )
}
