import useLanguageAdmin from './useLanguageAdmin'
import { usePageTitle } from '@/branding'
import { usePageSize } from '@shared/hooks/useListPreferences'
import { useEffect, useState } from 'react'
import { Alert, Button, Spin, Tag } from 'antd'
import DataList from '@shared/components/DataList'
import { languageApi } from '@/api/language'
import type { Language, LanguageCatalog } from '@/types/language'
import { LanguageEditor } from './Editors'
import Maintenance from './Maintenance'
import styles from '../Crud/Crud.module.css'

export default function Languages({ maintenance = false }: { maintenance?: boolean }) {
  const { ui, text } = useLanguageAdmin()
  usePageTitle(maintenance ? text('LangText.Title') : text('Language.Title'))
  const [catalog, setCatalog] = useState<LanguageCatalog>()
  const [revision, setRevision] = useState(0)
  const [failed, setFailed] = useState(false)
  const reload = () => setRevision((n) => n + 1)
  useEffect(() => {
    let active = true
    languageApi
      .catalog()
      .then((data) => {
        if (active) {
          setCatalog(data)
          setFailed(false)
        }
      })
      .catch(() => {
        if (active) setFailed(true)
      })
    return () => {
      active = false
    }
  }, [revision])
  if (failed)
    return (
      <Alert
        type="error"
        title={text('Language.LoadFailed')}
        action={<Button onClick={reload}>{ui('Button.TryAgain')}</Button>}
      />
    )
  if (!catalog) return <Spin />
  return maintenance ? (
    <Maintenance catalog={catalog} reload={reload} />
  ) : (
    <Configuration catalog={catalog} reload={reload} />
  )
}

function Configuration({ catalog, reload }: { catalog: LanguageCatalog; reload: () => void }) {
  const { ui, text } = useLanguageAdmin()
  const [editing, setEditing] = useState<Language>()
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(1)
  const [size, setSize] = usePageSize('/basc/languages')
  const rows = catalog.languages.filter((l) =>
    [l.langCode, l.lngNameCn, l.lngNameNl].some((v) => v.toLowerCase().includes(keyword))
  )
  const current = Math.min(page, Math.ceil(rows.length / size) || 1)
  return (
    <section className={styles.page} aria-label={text('Language.Title')}>
      <DataList<Language>
        resourceKey="/basc/languages"
        dataSource={rows.slice((current - 1) * size, current * size)}
        stickyHeader
        onSearch={(k) => {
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
        cardTitle="lngNameCn"
        columns={[
          { key: 'lngNameCn', title: text('Language.ChineseName'), render: (l) => l.lngNameCn },
          { key: 'langCode', title: text('Language.Code'), width: 145, render: (l) => l.langCode },
          {
            key: 'lngNameNl',
            title: text('Language.Native'),
            render: (l) => <bdi dir={l.isFromRtl ? 'rtl' : 'ltr'}>{l.lngNameNl}</bdi>
          },
          {
            key: 'isDefault',
            title: text('Language.SystemDefault'),
            width: 160,
            render: (l) => (l.isDefault ? <Tag color="blue">{text('Language.Default')}</Tag> : '—')
          },
          {
            key: 'isFromRtl',
            title: text('Language.Direction'),
            width: 145,
            render: (l) => (l.isFromRtl ? text('Language.Rtl') : text('Language.Ltr'))
          },
          {
            key: 'isActived',
            title: ui('Form.Status'),
            width: 95,
            render: (l) => (
              <Tag color={l.isActived ? 'green' : 'default'}>
                {l.isActived ? ui('Button.Enable') : ui('Button.Disable')}
              </Tag>
            )
          },
          { key: 'sortIndex', title: text('Language.Sort'), width: 80, render: (l) => l.sortIndex }
        ]}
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
