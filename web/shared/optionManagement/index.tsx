import useLanguage from '../i18n/useLanguage'
import { useState, useRef } from 'react'
import { Empty, Select } from 'antd'
import BackButton from '../components/BackButton'
import SearchBar from '../components/SearchBar'
import DataList from '../components/DataList'
import useMediaQuery from '../components/useMediaQuery'
import MultiLangText from '../components/MultiLangText'
import type { EditTarget, Row } from './types'
import type * as desktop from './DesktopTable'
import type Mobile from './MobileCards'
import Editor from './Editor'
import { useOptions } from './useOptions'
import styles from './index.module.css'

import type { Choice, OptionApi } from './types'

type Props = {
  className: string | undefined
  api: OptionApi
  desktop: typeof desktop
  mobile: typeof Mobile
  catalog?: { apps: Choice[]; loading: boolean; failure: React.ReactNode }
}

export default function OptionManager({
  api,
  desktop: { desktopColumns, usePanelWidth },
  mobile: MobileCards,
  catalog,
  className
}: Props) {
  const {
    ui,
    reference: { text }
  } = useLanguage()
  const mobile = useMediaQuery('(max-width: 767px)')
  const { ref: setLeft, width: leftWidth } = usePanelWidth()
  const { ref: setRight, width: rightWidth } = usePanelWidth()
  const [detail, setDetail] = useState(false)
  const apps = catalog?.apps ?? []
  const [editor, open] = useState<EditTarget>()
  const { kinds, items, current, choose, changeKinds } = useOptions(api.loadRows)
  const { appsId } = kinds.query
  const appName = (id: number) =>
    apps.find((a) => a.value === id)?.label ?? (catalog ? String(id) : '')
  const [draft, setDraft] = useState('')
  const queryRef = useRef<HTMLButtonElement>(null)
  const appFilter = catalog && (
    <Select
      aria-label={ui('Form.FilterApp')}
      className={styles.appFilter ?? ''}
      loading={catalog.loading}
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
        controlsClassName={styles.controls}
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
          await api.deleteOption(kind, row.id)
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
    <div className={[styles.page, className].join(' ')}>
      <section
        ref={setLeft}
        hidden={mobile && showItems}
        className={styles.panel}
        aria-label={ui('Form.OptionKind')}
      >
        {!editor && catalog?.failure}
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
          api={api}
          lookupError={catalog?.failure}
          target={editor}
          apps={catalog?.apps}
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
