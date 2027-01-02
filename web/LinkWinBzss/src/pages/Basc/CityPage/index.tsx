import useLanguage from '@shared/i18n/useLanguage'
import { useState } from 'react'
import { Tabs } from 'antd'
import CitiesPage from './CitiesPage'
import CityStationsPage from './CityStationsPage'
import styles from './index.module.css'

export default function CityPage() {
  const {
    reference: { text }
  } = useLanguage()
  const [revision, setRevision] = useState(0)
  return (
    <Tabs
      className={styles.tabs}
      defaultActiveKey="cities"
      tabBarGutter={0}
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
