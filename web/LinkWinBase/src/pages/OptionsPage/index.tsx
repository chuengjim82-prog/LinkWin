import useLanguage from '@shared/i18n/useLanguage'
import { useState, useEffect, useRef } from 'react'
import { Empty, Select } from 'antd'
import BackButton from '@shared/components/BackButton'
import SearchBar from '@shared/components/SearchBar'
import DataList from '@shared/components/DataList'
import useMediaQuery from '@shared/components/useMediaQuery'
import MultiLangText from '@shared/components/MultiLangText'
import { deleteOption } from '@/api/options'
import { languageApi } from '@/api/language'
import type { Choice, EditTarget, Row } from '@/types/options'
import { usePageTitle } from '@/branding'
import { desktopColumns, usePanelWidth } from './DesktopTable'
import MobileCards from './MobileCards'
import Editor from './Editor'
import { useOptions } from './useOptions'
import styles from './index.module.css'

export default function OptionsPage() {
  const {
    ui,
    reference: { text }
  } = useLanguage()
  usePageTitle(text('Options.Title'))
  const mobile = useMediaQuery('(max-width: 767px)')
  const { ref: setLeft, width: leftWidth } = usePanelWidth()
  const { ref: setRight, width: rightWidth } = usePanelWidth()
  const [detail, setDetail] = useState(false)
  const [catalog, setApps] = useState<Choice[]>([])
  const apps = catalog.map((a) => (a.value ? a : { ...a, label: text('Options.Public') }))
  const [editor, open] = useState<EditTarget>()
  const { kinds, items, current, choose, changeKinds } = useOptions()
  const { appsId } = kinds.query
  const appName = (id: number) => apps.find((a) => a.value === id)?.label ?? String(id)
  useEffect(() => {
    let active = true
    languageApi
      .catalog()
      .then((c) => {
        if (active) setApps(c.apps.map((a) => ({ value: a.id, label: a.name })))
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [])
  const [draft, setDraft] = useState('')
  const queryRef = useRef<HTMLButtonElement>(null)
  const appFilter = (
    <Select
      aria-label={ui('Form.FilterApp')}
      className={styles.appFilter ?? ''}
      popupMatchSelectWidth={170}
      allowClear
      placeholder={ui('Form.AllApps')}
      options={apps}
      value={appsId}
      onChange={(value) =>
        changeKinds({ ...kinds.query, appsId: value, keyword: draft.trim(), page: 1 })
      }
    />
  )
  function list(kind: boolean) {
    const source = kind ? kinds : items
    const q = source.query
    const update = kind ? changeKinds : items.setQuery
    const search = (keyword: string) => update({ ...q, page: 1, keyword })
    const create = () => open({ kind })
    return (
      <DataList<Row>
        key={kind ? 'kind' : current?.id}
        stickyHeader
        columns={desktopColumns(kind, appName, text, kind ? leftWidth : rightWidth)}
        actionWidth={88}
        tableWidth={250}
        searchLabel={kind ? ui('Form.OptionKind') : ui('Form.OptionItem')}
        dataSource={source.rows}
        {...(kind
          ? {
              selectedId: current?.id ?? null,
              onSelect: (value: number) => {
                choose(value)
                setDetail(true)
              }
            }
          : {})}
        loading={source.loading}
        error={source.error}
        retry={source.retry}
        filters={
          kind ? (
            <SearchBar
              compact
              label={ui('Form.OptionKind')}
              queryRef={queryRef}
              placeholder={
                leftWidth < 400
                  ? ui('Form.SearchShort')
                  : ui('Form.SearchNamed', { name: ui('Form.OptionKind') })
              }
              value={draft}
              onChange={setDraft}
              loading={source.loading}
              createDisabled={source.loading || !!source.error}
              onSearch={search}
              onCreate={create}
            >
              {appFilter}
            </SearchBar>
          ) : null
        }
        {...(kind ? { focusReturnRef: queryRef } : {})}
        onSearch={search}
        onCreate={create}
        onEdit={(row) => open({ kind, row })}
        onDelete={async (row) => {
          await deleteOption(kind, row.id)
          source.update(row.id)
        }}
        cardClassName={styles.card}
        cardContent={(row, actions) => (
          <MobileCards row={row} actions={actions} appName={appName} />
        )}
        page={{
          compact: !mobile && leftWidth < 540,
          current: q.page,
          size: q.size,
          total: source.total,
          onChange: (page, size) => update({ ...q, page, size })
        }}
      />
    )
  }
  const showItems = !!current && (!mobile || detail)
  return (
    <div className={styles.page}>
      <section
        ref={setLeft}
        hidden={mobile && showItems}
        className={styles.panel}
        aria-label={ui('Form.OptionKind')}
      >
        {list(true)}
      </section>
      {showItems ? (
        <section ref={setRight} className={styles.panel} aria-label={ui('Form.OptionItem')}>
          {mobile && (
            <div className={styles.header}>
              <BackButton onClick={() => setDetail(false)}>{text('Options.Back')}</BackButton>
              <strong>
                <MultiLangText value={current.names} empty={current.displayName} /> ·{' '}
                {ui('Form.OptionItem')}
              </strong>
            </div>
          )}
          {list(false)}
        </section>
      ) : (
        !mobile && (
          <section className={styles.panel}>
            <Empty description={text('Options.Choose')} />
          </section>
        )
      )}
      {editor && (
        <Editor
          target={editor}
          apps={apps}
          appsId={appsId ?? 0}
          current={current}
          appName={appName}
          onCancel={() => open(undefined)}
          onSaved={(row) => (editor.kind ? kinds : items).update(row.id, row)}
        />
      )}
    </div>
  )
}
