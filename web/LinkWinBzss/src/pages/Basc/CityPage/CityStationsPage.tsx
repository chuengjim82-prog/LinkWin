import { Alert, Button } from 'antd'
import useLanguage from '@shared/i18n/useLanguage'
import { useLocationList } from '@/components/useLocationList'
import { ResourcePage } from '@/components/Resource/ResourcePage'
import type { ResourceDef } from '@/resources'
import { columnWidths } from './DesktopTable'
import { stationHeader } from './MobileCards'
import styles from './index.module.css'

export default function CityStationsPage() {
  const { langCode, defaultCode, ui, reference } = useLanguage()
  const cities = useLocationList('city', true)
  const countries = useLocationList('country', true)
  const codes = new Map(countries.rows?.map((row) => [row.id, row.code2]))
  const options = cities.rows?.map(({ id, countryId, names }) => {
    const name = names[langCode] || names[defaultCode] || names.zh
    const code = codes.get(countryId)
    return {
      value: id,
      label: code ? name + ' (' + code + ')' : name,
      searchText: [...Object.values(names), code].join(' ')
    }
  })
  const resource: ResourceDef = {
    key: 'city-stations',
    title: '城市站点',
    path: '/base/city-station',
    columns: [
      { dataIndex: 'names', title: '站点名称' },
      { dataIndex: 'cityId', title: '所在城市' },
      { dataIndex: 'sortIndex', title: '排序' },
      { dataIndex: 'isActived', title: '启用' },
      { dataIndex: 'remark', title: '备注' }
    ],
    fields: [
      {
        name: 'cityId',
        label: '所在城市',
        type: 'number',
        control: 'lookup',
        required: true,
        options
      },
      { name: 'names', label: '站点名称', type: 'text', control: 'multiLang', required: true },
      {
        name: 'sortIndex',
        label: '排序',
        type: 'number',
        integer: true,
        defaultValue: 0,
        required: true
      },
      { name: 'isActived', label: '启用', type: 'bool', defaultValue: true },
      { name: 'remark', label: '备注', type: 'textarea', maxLength: 2000 }
    ]
  }
  return (
    <>
      {cities.error && (
        <Alert
          type="error"
          title={reference.text('Customer.CityFailed', { error: cities.error })}
          action={<Button onClick={cities.retry}>{ui('Button.TryAgain')}</Button>}
        />
      )}
      <ResourcePage
        resource={resource}
        columnWidths={columnWidths}
        cardHeader={stationHeader}
        mobileCardClass={styles.card}
      />
    </>
  )
}
