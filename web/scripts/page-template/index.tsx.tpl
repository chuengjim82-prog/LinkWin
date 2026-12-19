import { useState } from 'react'
import DataList from '@shared/components/DataList'
import { desktopColumns } from './DesktopTable'
import MobileCards from './MobileCards'
import styles from './index.module.css'

export type Row = { id: number; name: string }
const title = __TITLE__
// 接入业务接口时，在此页面统一处理查询和分页。
const rows: Row[] = []

export default function __PAGE__() {
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState({ current: 1, size: 20 })
  const filtered = rows.filter(row => row.name.includes(keyword))
  const start = (page.current - 1) * page.size
  return (
    <section className={styles.page} aria-label={title}>
      <DataList<Row>
        stickyHeader
        columns={desktopColumns}
        dataSource={filtered.slice(start, start + page.size)}
        cardClassName={styles.card}
        cardContent={(row, actions) => <MobileCards row={row} actions={actions} />}
        onSearch={value => {
          setKeyword(value)
          setPage({ ...page, current: 1 })
        }}
        page={{ ...page, total: filtered.length, onChange: (current, size) => setPage({ current, size }) }}
      />
    </section>
  )
}
