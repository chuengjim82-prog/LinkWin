import { langItemApi } from '@/api/Basc/LangItem'
import type { LangItem } from '@/types/Basc/LangItem'
import CatalogView from '@/components/Language/CatalogView'
import { useColumns } from './DesktopTable'
import { cardTitle } from './MobileCards'
import { useAutoSearch } from '@shared/hooks/useAutoSearch'
import { readPageSize, writePageSize } from '@shared/hooks/useListPreferences'
import PageDrawer from '@shared/components/PageDrawer'
import { useEffect, useState } from 'react'
import { Button, Flex, Input, Select, Tabs, Tag, Empty } from 'antd'
import { PlusOutlined, ApartmentOutlined } from '@ant-design/icons'
import useLanguageAdmin from '@/components/Language/useLanguageAdmin'
import DataList from '@shared/components/DataList'
import useMediaQuery from '@shared/components/useMediaQuery'
import { languageApi } from '@/api/Basc/LanguageAdmin'
import { type LangAreaType, type LangArea, type LanguageCatalog } from '@/types/Basc/LanguageAdmin'
import type { PagedResult } from '@/types/Common/Api'
import { AreaEditor, LangItemEditor } from '@/components/Language/Editors'
import HealthDrawer from './HealthDrawer'
import AreaTree from './AreaTree'
import styles from './index.module.css'
import crud from '@/pages/Crud/Crud.module.css'

export default function LangItemPage() {
  return <CatalogView maintenance view={Maintenance} />
}
function Maintenance({ catalog, reload }: { catalog: LanguageCatalog; reload: () => void }) {
  const { ui, rtl, text, areaTypes, applicationName } = useLanguageAdmin()
  const mobile = useMediaQuery('(max-width: 767px)')
  const [open, setOpen] = useState(false)
  const [revision, setRevision] = useState(0)
  const [selected, setSelected] = useState(0)
  const [editing, setEditing] = useState<LangArea>()
  const [app, setApp] = useState<number>()
  const [filter, setFilter] = useState<LangAreaType>()
  const areas = catalog.areas.filter(
    (a) => (app === undefined || a.appsId === app) && (!filter || a.areaType === filter)
  )
  const area = areas.find((a) => a.id === selected) ?? areas[0]
  const tree = (
    <AreaTree
      filter={filter}
      app={app}
      catalog={catalog}
      selected={area?.id ?? 0}
      select={(id) => {
        setSelected(id)
        setOpen(false)
      }}
      edit={setEditing}
      remove={async (id) => {
        await languageApi.area.remove(id)
        reload()
      }}
    />
  )
  return (
    <div className={styles.layout}>
      <div className={styles.tabBar}>
        <Tabs
          className={crud.appTabs ?? ''}
          aria-label={text('LangArea.FilterApp')}
          activeKey={String(app ?? 'all')}
          items={[
            { key: 'all', label: ui('Form.AllApps') },
            ...catalog.apps.map((item) => ({ key: String(item.id), label: applicationName(item) }))
          ]}
          onChange={(key) => setApp(key === 'all' ? undefined : Number(key))}
        />
        <Tabs
          className={`${crud.appTabs} ${styles.typeTabs}`}
          aria-label={text('LangArea.FilterType')}
          activeKey={String(filter ?? 'all')}
          items={[
            { key: 'all', label: ui('Form.AllTypes') },
            ...areaTypes.map(({ value, label }) => ({ key: String(value), label }))
          ]}
          onChange={(key) => setFilter(areaTypes.find((type) => String(type.value) === key)?.value)}
        />
      </div>
      {mobile ? (
        <PageDrawer
          title={text('LangArea.Title')}
          classNames={{ body: styles.moduleDrawerBody ?? '' }}
          placement={rtl ? 'right' : 'left'}
          size="90%"
          open={open}
          onClose={() => setOpen(false)}
        >
          {tree}
        </PageDrawer>
      ) : (
        tree
      )}
      <section className={crud.page} aria-label={text('LangItem.Title')}>
        <div className={styles.heading}>
          {mobile && (
            <Button icon={<ApartmentOutlined aria-hidden />} onClick={() => setOpen(true)}>
              {ui('Form.Module')}
            </Button>
          )}
          <strong>{area?.areaName ?? text('LangItem.Title')}</strong>
          {area && (
            <Tag color="blue">{areaTypes.find((t) => t.value === area.areaType)?.label}</Tag>
          )}
          {area && <Tag>{area.areaCode}</Tag>}
          {area && (
            <Button
              type="link"
              onClick={() =>
                setEditing({
                  ...area,
                  id: 0,
                  areaCode: '',
                  areaName: '',
                  remark: null,
                  sortIndex: 0
                })
              }
            >
              {text('LangArea.AddSibling')}
            </Button>
          )}
          <HealthDrawer catalog={catalog} saved={() => setRevision((n) => n + 1)} />
        </div>
        {area ? (
          <TextList
            key={area.id}
            revision={revision}
            area={area}
            catalog={catalog}
            reload={reload}
          />
        ) : (
          <div className={styles.empty}>
            <Empty description={text('LangArea.Empty')}>
              <Button
                type="primary"
                onClick={() =>
                  setEditing({
                    id: 0,
                    appsId: app ?? 0,
                    areaType: filter ?? 1,
                    parentId: 0,
                    areaName: '',
                    areaCode: '',
                    sortIndex: 0
                  })
                }
              >
                {app ? text('LangArea.AddRoot') : text('LangArea.AddShared')}
              </Button>
            </Empty>
          </div>
        )}
      </section>
      {editing && (
        <AreaEditor
          catalog={catalog}
          row={editing}
          onContinue={(sortIndex, values) => {
            setEditing({
              ...editing,
              areaType: values.areaType,
              parentId: values.parentId,
              sortIndex
            })
            reload()
          }}
          close={() => setEditing(undefined)}
          saved={(id, values) => {
            if (filter) setFilter(values.areaType)
            setEditing(undefined)
            setSelected(id)
            setOpen(false)
            reload()
          }}
        />
      )}
    </div>
  )
}

function TextList({
  revision,
  area,
  catalog,
  reload
}: {
  revision: number
  area: LangArea
  catalog: LanguageCatalog
  reload: () => void
}) {
  const { ui, text, languageName } = useLanguageAdmin()
  const areaId = area.id
  const dataArea = area.areaType === 3
  const [editing, setEditing] = useState<LangItem>()
  const [keyword, setKeyword] = useState('')
  const [missing, setMissing] = useState<number>()
  const [query, setQuery] = useState(() => ({
    page: 1,
    size: readPageSize('/basc/lang-item'),
    keyword: '',
    missing: 0
  }))
  const [data, setData] = useState<PagedResult<LangItem>>({ total: 0, items: [] })
  const [failed, setFailed] = useState(false)
  const [finished, setFinished] = useState<typeof query>()
  const search = () =>
    setQuery({ ...query, page: 1, keyword: keyword.trim(), missing: missing ?? 0 })
  const auto = useAutoSearch(search)
  const loading = query !== finished
  const languages = catalog.languages.filter((l) => l.isActived && l.langCode !== 'zh')
  const columns = useColumns(languages)
  const refresh = () => setQuery((q) => ({ ...q }))
  useEffect(() => {
    let active = true
    const { page, size, keyword, missing } = query
    langItemApi
      .page({ areaId, page, size, keyword, ...(missing ? { missingLanguageId: missing } : {}) })
      .then((result) => {
        if (!active) return
        setFailed(false)
        if (page > 1 && (page - 1) * size >= result.total)
          setQuery((q) => ({ ...q, page: Math.ceil(result.total / size) || 1 }))
        else setData(result)
      })
      .catch(() => {
        if (active) setFailed(true)
      })
      .finally(() => {
        if (active) setFinished(query)
      })
    return () => {
      active = false
    }
  }, [query, areaId, revision])
  return (
    <>
      <DataList<LangItem>
        actionWidth={dataArea ? 165 : 112}
        stickyHeader
        loading={loading}
        error={!loading && failed ? text('LangItem.LoadFailed') : null}
        retry={refresh}
        filters={
          <form
            className={styles.filters}
            onSubmit={(e) => {
              e.preventDefault()
              auto.cancel()
              search()
            }}
          >
            <Input
              allowClear
              aria-label={text('LangItem.Search')}
              placeholder={ui('Form.TextSearch')}
              value={keyword}
              {...auto.composition}
              onChange={(e) => {
                setKeyword(e.target.value)
                auto.schedule(e.target.value)
              }}
            />
            <Select
              allowClear
              aria-label={text('LangItem.MissingLanguage')}
              placeholder={text('LangItem.FilterMissing')}
              value={missing}
              options={languages.map((l) => ({
                value: l.id,
                label: text('LangItem.MissingFor', { name: languageName(l) })
              }))}
              onChange={(value: number | undefined) => {
                auto.cancel()
                setMissing(value)
                setQuery({ ...query, page: 1, keyword: keyword.trim(), missing: value ?? 0 })
              }}
            />
            <Flex gap={4} align="center">
              <Button type="primary" htmlType="submit">
                {ui('Button.Search')}
              </Button>
              <Button
                onClick={() => {
                  auto.cancel()
                  setKeyword('')
                  setMissing(undefined)
                  setQuery({ ...query, page: 1, keyword: '', missing: 0 })
                }}
              >
                {ui('Button.Reset')}
              </Button>
              {!dataArea && (
                <Button
                  type="primary"
                  icon={<PlusOutlined />}
                  onClick={() =>
                    setEditing({
                      id: 0,
                      areaId,
                      textCode: '',
                      textName: '',
                      defaultVal: '',
                      sortIndex: 0,
                      translations: {}
                    })
                  }
                >
                  {text('LangItem.Create')}
                </Button>
              )}
            </Flex>
            {dataArea && <Tag>{text('LangItem.DataHint')}</Tag>}
          </form>
        }
        cardTitle={cardTitle}
        columns={columns}
        dataSource={data.items}
        page={{
          current: query.page,
          size: query.size,
          total: data.total,
          onChange: (page, size) => {
            if (size !== query.size) writePageSize('/basc/lang-item', size)
            setQuery({ ...query, page, size })
          }
        }}
        actions={
          dataArea
            ? (row) => (
                <Button type="link" size="small" onClick={() => setEditing(row)}>
                  {text('LangItem.EditTranslation')}
                </Button>
              )
            : undefined
        }
        onEdit={setEditing}
        onDelete={async (t) => {
          await langItemApi.remove(t.id)
          reload()
          refresh()
        }}
      />
      {editing && (
        <LangItemEditor
          catalog={catalog}
          row={editing}
          onContinue={(sortIndex) => {
            setEditing({ ...editing, sortIndex, translations: {} })
            if (!area.hasTexts) reload()
            refresh()
          }}
          close={() => setEditing(undefined)}
          saved={() => {
            if (!editing.id) reload()
            setEditing(undefined)
            refresh()
          }}
        />
      )}
    </>
  )
}
