import { useAutoSearch } from '@shared/hooks/useAutoSearch'
import { readPageSize, writePageSize } from '@shared/hooks/useListPreferences'
import PageDrawer from '@shared/components/PageDrawer'
import { useEffect, useState } from 'react'
import { Button, Flex, Input, Select, Tag, Empty } from 'antd'
import { PlusOutlined, ApartmentOutlined } from '@ant-design/icons'
import MultiLangText from '@shared/components/MultiLangText'
import useLanguageAdmin from './useLanguageAdmin'
import DataList from '@shared/components/DataList'
import useMediaQuery from '@shared/components/useMediaQuery'
import { languageApi } from '@/api/language'
import {
  type LangAreaType,
  type LangArea,
  type LanguageCatalog,
  type LangText
} from '@/types/language'
import type { PagedResult } from '@/types/api'
import { AreaEditor, TextEditor } from './Editors'
import AreaTree from './AreaTree'
import styles from './Languages.module.css'
import crud from '../Crud/Crud.module.css'

export default function Maintenance({
  catalog,
  reload
}: {
  catalog: LanguageCatalog
  reload: () => void
}) {
  const { ui, rtl, text, areaTypes } = useLanguageAdmin()
  const mobile = useMediaQuery('(max-width: 767px)')
  const [open, setOpen] = useState(false)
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
      setFilter={setFilter}
      app={app}
      setApp={setApp}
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
      <section className={crud.page} aria-label={text('LangText.Title')}>
        <div className={styles.heading}>
          {mobile && (
            <Button icon={<ApartmentOutlined aria-hidden />} onClick={() => setOpen(true)}>
              {ui('Form.Module')}
            </Button>
          )}
          <strong>{area?.areaName ?? text('LangText.Title')}</strong>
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
        </div>
        {area ? (
          <TextList key={area.id} area={area} catalog={catalog} reload={reload} />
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
  area,
  catalog,
  reload
}: {
  area: LangArea
  catalog: LanguageCatalog
  reload: () => void
}) {
  const { ui, text, languageName } = useLanguageAdmin()
  const areaId = area.id
  const dataArea = area.areaType === 3
  const [editing, setEditing] = useState<LangText>()
  const [keyword, setKeyword] = useState('')
  const [missing, setMissing] = useState<number>()
  const [query, setQuery] = useState(() => ({
    page: 1,
    size: readPageSize('/basc/languages/texts'),
    keyword: '',
    missing: 0
  }))
  const [data, setData] = useState<PagedResult<LangText>>({ total: 0, items: [] })
  const [failed, setFailed] = useState(false)
  const [finished, setFinished] = useState<typeof query>()
  const search = () =>
    setQuery({ ...query, page: 1, keyword: keyword.trim(), missing: missing ?? 0 })
  const auto = useAutoSearch(search)
  const loading = query !== finished
  const languages = catalog.languages.filter((l) => l.isActived && l.langCode !== 'zh')
  const refresh = () => setQuery((q) => ({ ...q }))
  useEffect(() => {
    let active = true
    const { page, size, keyword, missing } = query
    languageApi
      .texts({ areaId, page, size, keyword, ...(missing ? { missingLanguageId: missing } : {}) })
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
  }, [query, areaId])
  return (
    <>
      <DataList<LangText>
        actionWidth={dataArea ? 165 : 112}
        stickyHeader
        loading={loading}
        error={!loading && failed ? text('LangText.LoadFailed') : null}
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
              aria-label={text('LangText.Search')}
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
              aria-label={text('LangText.MissingLanguage')}
              placeholder={text('LangText.FilterMissing')}
              value={missing}
              options={languages.map((l) => ({
                value: l.id,
                label: text('LangText.MissingFor', { name: languageName(l) })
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
                  {text('LangText.Create')}
                </Button>
              )}
            </Flex>
            {dataArea && <Tag>{text('LangText.DataHint')}</Tag>}
          </form>
        }
        cardTitle="textName"
        columns={[
          { key: 'textCode', title: text('LangText.Code'), width: 170, render: (t) => t.textCode },
          { key: 'textName', title: text('LangText.Name'), width: 170, render: (t) => t.textName },
          {
            key: 'defaultVal',
            title: text('LangText.Original'),
            width: 190,
            render: (t) => <bdi dir="ltr">{t.defaultVal}</bdi>
          },
          ...languages.map((l) => ({
            key: 'lang' + l.id,
            title: languageName(l),
            width: 200,
            render: (t: LangText) => (
              <MultiLangText
                value={{ [l.langCode]: t.translations[l.id] }}
                language={l.langCode}
                rtl={l.isFromRtl}
                empty={<Tag color="orange">{text('LangText.Untranslated')}</Tag>}
              />
            )
          })),
          { key: 'sortIndex', title: text('Language.Sort'), width: 80, render: (t) => t.sortIndex }
        ]}
        dataSource={data.items}
        page={{
          current: query.page,
          size: query.size,
          total: data.total,
          onChange: (page, size) => {
            if (size !== query.size) writePageSize('/basc/languages/texts', size)
            setQuery({ ...query, page, size })
          }
        }}
        actions={
          dataArea
            ? (row) => (
                <Button type="link" size="small" onClick={() => setEditing(row)}>
                  {text('LangText.EditTranslation')}
                </Button>
              )
            : undefined
        }
        onEdit={setEditing}
        onDelete={async (t) => {
          await languageApi.text.remove(t.id)
          reload()
          refresh()
        }}
      />
      {editing && (
        <TextEditor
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
