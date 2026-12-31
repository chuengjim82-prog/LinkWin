import { useStatusLanguage } from './options'
import { useRef, useState } from 'react'
import { Select } from 'antd'
import SearchBar from '@shared/components/SearchBar'
import DataList from '@shared/components/DataList'
import useMediaQuery from '@shared/components/useMediaQuery'
import type { Serv6Status, StatusScope } from '@/types/Base/Serv6Status'
import { ServiceTabs } from '@/components/Service/ServiceTabs'
import guide from '@/components/Service/ServicesPage.module.css'
import tabs from '@/components/Service/ServiceItemPage.module.css'
import Editor from './Editor'
import MobileCards from './MobileCards'
import { useStatusColumns } from './DesktopTable'
import useServ6Statuses from './useServ6Statuses'
import styles from './index.module.css'

export default function Serv6StatusPage() {
  const { ui, text, levels, name } = useStatusLanguage()
  const narrow = useMediaQuery('(max-width: 480px)')
  const queryRef = useRef<HTMLButtonElement>(null)
  const {
    list,
    level,
    setLevel,
    kindId,
    setKindId,
    types,
    typeId,
    setTypeId,
    items,
    itemId,
    setItemId,
    editing,
    setEditing,
    options,
    error,
    setError,
    setAttempt,
    handleDelete
  } = useServ6Statuses()
  const [draft, setDraft] = useState(list.keyword)
  const loading = list.loading || (!options && !error)
  const { search } = list
  const columns = useStatusColumns(options)
  const tab = (row: StatusScope) => ({
    id: row.id,
    code: row.code,
    displayName: name(row.names, row.displayName || row.code)
  })
  const activeItem = itemId ?? -1
  return (
    <section className={guide.catalog} aria-label={ui('Form.Serv6Status')}>
      {options && kindId !== undefined && (
        <div className={guide.switcher + ' ' + tabs.tabs}>
          <ServiceTabs
            label={text('Serv6Status.Kind')}
            panel="status-services"
            kinds={options.kinds.map(tab)}
            selectedId={kindId}
            select={(id) => {
              if (id === kindId) return
              setKindId(id)
              setTypeId(undefined)
              setItemId(undefined)
              search(draft)
            }}
          />
          <div
            id="status-services"
            role="tabpanel"
            aria-labelledby={'status-services-tab-' + kindId}
            className={tabs.services}
          >
            <ServiceTabs
              label={text('Serv6Status.Service')}
              panel="status-list"
              kinds={[
                { id: -1, displayName: ui('Form.All'), code: '' },
                ...items.map(tab),
                { id: 0, displayName: text('Serv6Status.General'), code: '' }
              ]}
              selectedId={activeItem}
              select={(id) => {
                if (id > 0 && level === 1) setLevel(0)
                setItemId(id < 0 ? undefined : id)
                search(draft)
              }}
            />
          </div>
        </div>
      )}
      <div
        className={styles.page}
        id="status-list"
        role={kindId ? 'tabpanel' : undefined}
        aria-labelledby={kindId ? 'status-list-tab-' + activeItem : undefined}
      >
        <DataList<Serv6Status>
          resourceKey="serv6-statuses"
          columns={columns}
          cardClassName={styles.card}
          cardContent={(row, actions) => (
            <MobileCards row={row} actions={actions} columns={columns} />
          )}
          dataSource={list.rows}
          loading={loading}
          error={error || list.error}
          retry={() => {
            if (error) {
              setError('')
              setAttempt((n) => n + 1)
            }
            if (list.error) list.refresh()
          }}
          interactionBlocked={list.loading || list.syncing || !options || !!list.error}
          focusReturnRef={queryRef}
          filters={
            <SearchBar
              compact
              queryRef={queryRef}
              label={ui('Form.Serv6Status')}
              placeholder={narrow ? ui('Button.Search') : undefined}
              value={draft}
              onChange={setDraft}
              onSearch={search}
              loading={loading}
              onCreate={() => setEditing(null)}
              createDisabled={loading || !options || list.syncing || !!list.error}
            >
              <Select<number>
                aria-label={text('Serv6Status.Type')}
                className={styles.subtype}
                popupMatchSelectWidth={220}
                disabled={!options}
                value={typeId ?? -1}
                options={[
                  { value: -1, label: text('Serv6Status.AllTypes') },
                  { value: 0, label: text('Serv6Status.General') },
                  ...types.map((type) => ({
                    value: type.id,
                    label: name(type.names, type.displayName || type.code)
                  }))
                ]}
                labelRender={({ label, value }) =>
                  value === -1 ? (
                    <>
                      <span className={styles.full}>{label}</span>
                      <span className={styles.short}>{text('Serv6Status.TypeShort')}</span>
                    </>
                  ) : (
                    label
                  )
                }
                onChange={(value) => {
                  setTypeId(value === -1 ? undefined : value)
                  search(draft)
                }}
              />
              <Select
                aria-label={text('Serv6Status.Level')}
                className={styles.level}
                popupMatchSelectWidth={180}
                labelRender={({ label, value }) => (
                  <>
                    <span className={styles.full}>{label}</span>
                    <span className={styles.short}>
                      {value === 0
                        ? text('Serv6Status.Short')
                        : value === 1
                          ? text('Serv6Status.One')
                          : text('Serv6Status.Two')}
                    </span>
                  </>
                )}
                options={[{ value: 0, label: text('Serv6Status.AllLevels') }, ...levels]}
                value={level}
                onChange={(value) => {
                  setLevel(value)
                  if (value === 1) setItemId(undefined)
                  search(draft)
                }}
              />
            </SearchBar>
          }
          onEdit={setEditing}
          onDelete={handleDelete}
          page={{
            current: list.page,
            size: list.pageSize,
            total: list.total,
            onChange: (page, size) => {
              list.setPageSize(size)
              list.setPage(page)
            }
          }}
        />
      </div>
      {editing !== undefined && options && (
        <Editor
          row={editing}
          kindId={kindId}
          itemId={itemId}
          level={level}
          options={options}
          onClose={() => setEditing(undefined)}
          onSaved={() => {
            list.syncPage()
            setAttempt((n) => n + 1)
          }}
        />
      )}
    </section>
  )
}
