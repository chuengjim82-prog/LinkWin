import useLanguage from '@shared/i18n/useLanguage'
import { usePageTitle } from '@/branding'
import { useEffect, useState } from 'react'
import { Alert, Button, Spin, Tag } from 'antd'
import DataList from '@shared/components/DataList'
import { languageApi } from '@/api/language'
import type { Language, LanguageCatalog } from '@/types/language'
import { LanguageEditor } from './Editors'
import Maintenance from './Maintenance'
import styles from '../Crud/Crud.module.css'

export default function Languages({ maintenance = false }: { maintenance?: boolean }) {
  const { ui } = useLanguage()
  usePageTitle(maintenance ? '语言维护' : '语言配置')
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
        title="语言配置加载失败"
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
  const { ui } = useLanguage()
  const [editing, setEditing] = useState<Language>()
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(1)
  const [size, setSize] = useState(20)
  const rows = catalog.languages.filter((l) =>
    [l.langCode, l.lngNameCn, l.lngNameNl].some((v) => v.toLowerCase().includes(keyword))
  )
  const current = Math.min(page, Math.ceil(rows.length / size) || 1)
  return (
    <section className={styles.page} aria-label="语言配置">
      <DataList<Language>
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
          { key: 'lngNameCn', title: '中文名称', render: (l) => l.lngNameCn },
          { key: 'langCode', title: '语言编码', width: 120, render: (l) => l.langCode },
          {
            key: 'lngNameNl',
            title: '语言本名',
            render: (l) => <bdi dir={l.isFromRtl ? 'rtl' : 'ltr'}>{l.lngNameNl}</bdi>
          },
          {
            key: 'isDefault',
            title: '系统默认',
            width: 110,
            render: (l) => (l.isDefault ? <Tag color="blue">默认</Tag> : '—')
          },
          {
            key: 'isFromRtl',
            title: '文字方向',
            width: 120,
            render: (l) => (l.isFromRtl ? '从右向左' : '从左向右')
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
          { key: 'sortIndex', title: '排序', width: 80, render: (l) => l.sortIndex }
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
