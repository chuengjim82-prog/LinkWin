import { useState } from 'react'
import DataList from '@shared/components/DataList'
import { desktopColumns } from './DesktopTable'
import MobileCards from './MobileCards'
import styles from './index.module.css'

export type Row = { id: number; name: string }
const title = __TITLE__
// 业务接口放在 src/api/<Module>/<Entity>.ts，由本页或同目录 hook 调用。不要在两端布局里重复请求。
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
        // 标准查询由 DataList 内置 SearchBar 处理，组合条件改用 filters 传入 SearchBar。
        onSearch={value => {
          setKeyword(value)
          setPage(previous => ({ ...previous, current: 1 }))
        }}
        page={{ ...page, total: filtered.length, onChange: (current, size) => setPage({ current, size }) }}
      />
    </section>
  )
}
