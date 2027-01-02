import PageTabs from '@shared/components/PageTabs'
import useLanguage from '@shared/i18n/useLanguage'
import { useState } from 'react'
import CitiesPage from './CitiesPage'
import CityStationsPage from './CityStationsPage'

export default function CityPage() {
  const {
    reference: { text }
  } = useLanguage()
  const [revision, setRevision] = useState(0)
  return (
    <PageTabs
      defaultActiveKey="cities"
      items={[
        {
          key: 'cities',
          label: text('City.Title'),
          children: <CitiesPage onChanged={() => setRevision((value) => value + 1)} />
        },
        {
          key: 'stations',
          label: text('CityStation.Title'),
          children: <CityStationsPage key={revision} />
        }
      ]}
    />
  )
}
