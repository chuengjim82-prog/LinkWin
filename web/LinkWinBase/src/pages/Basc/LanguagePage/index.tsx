import CatalogView from '@/components/Language/CatalogView'
import { useColumns } from './DesktopTable'
import { cardTitle } from './MobileCards'
import useLanguageAdmin from '@/components/Language/useLanguageAdmin'
import { usePageSize } from '@shared/hooks/useListPreferences'
import { useState } from 'react'
import DataList from '@shared/components/DataList'
import { languageApi } from '@/api/Basc/LanguageAdmin'
import type { Language, LanguageCatalog } from '@/types/Basc/LanguageAdmin'
import { LanguageEditor } from '@/components/Language/Editors'
import styles from './index.module.css'

export default function LanguagePage() {
  return <CatalogView view={Configuration} />
}
function Configuration({ catalog, reload }: { catalog: LanguageCatalog; reload: () => void }) {
  const { ui, text } = useLanguageAdmin()
  const [editing, setEditing] = useState<Language>()
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(1)
  const [size, setSize] = usePageSize('/basc/language')
  const columns = useColumns()
  const rows = catalog.languages.filter((l) =>
    [l.langCode, l.lngNameCn, l.lngNameNl].some((v) => v.toLowerCase().includes(keyword))
  )
  const current = Math.min(page, Math.ceil(rows.length / size) || 1)
  return (
    <section className={styles.page} aria-label={text('Language.Title')}>
      <DataList<Language>
        resourceKey="/basc/language"
        dataSource={rows.slice((current - 1) * size, current * size)}
        stickyHeader
        onSearch={(k, source) => {
          if (source === 'manual') reload()
          setKeyword(k.trim().toLowerCase())
          setPage(1)
        }}
        searchLabel={ui('Form.LanguageSearch')}
        onCreate={() =>
          setEditing({
            id: 0,
            langCode: '',
            lngNameCn: '',
            lngNameNl: '',
            sortIndex: catalog.languages.length + 1,
            isDefault: !catalog.languages.length,
            isActived: true,
            isFromRtl: false
          })
        }
        onEdit={setEditing}
        onDelete={async (row) => {
          await languageApi.language.remove(row.id)
          reload()
        }}
        cardTitle={cardTitle}
        columns={columns}
        page={{
          current,
          size,
          total: rows.length,
          onChange: (p, s) => {
            setPage(p)
            setSize(s)
          }
        }}
      />
      {editing && (
        <LanguageEditor
          row={editing}
          onContinue={(sortIndex) => {
            setEditing({ ...editing, sortIndex, isDefault: false })
            reload()
          }}
          close={() => setEditing(undefined)}
          saved={() => {
            setEditing(undefined)
            reload()
          }}
        />
      )}
    </section>
  )
}
