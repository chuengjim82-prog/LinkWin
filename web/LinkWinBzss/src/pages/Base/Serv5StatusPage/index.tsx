import { useStatusLanguage } from './options'
import { useRef, useState } from 'react'
import { Select } from 'antd'
import SearchBar from '@shared/components/SearchBar'
import DataList from '@shared/components/DataList'
import type { OrderStatus, StatusScope } from '@/types/Base/Serv5Status'
import { ServiceTabs } from '@/components/Service/ServiceTabs'
import guide from '@/components/Service/ServicesPage.module.css'
import tabs from '@/components/Service/ServiceItemPage.module.css'
import Editor from './Editor'
import MobileCards from './MobileCards'
import { useStatusColumns } from './DesktopTable'
import useOrderStatuses from './useOrderStatuses'
import styles from './index.module.css'

export default function Serv5StatusPage() {
  const { ui, text, levels, name } = useStatusLanguage()
  const queryRef = useRef<HTMLButtonElement>(null)
  const {
    list,
    level,
    setLevel,
    kindId,
    setKindId,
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
  } = useOrderStatuses()
  const [draft, setDraft] = useState(list.keyword)
  const loading = list.loading || (!options && !error)
  function search(keyword: string) {
    list.setPage(1)
    list.setKeyword(keyword.trim())
  }
  const columns = useStatusColumns(options)
  const tab = (row: StatusScope) => ({
    id: row.id,
    code: row.code,
    displayName: name(row.names, row.displayName || row.code)
  })
  const activeItem = itemId ?? -1
  return (
    <section className={guide.catalog} aria-label={ui('Form.OrderStatus')}>
      {options && kindId !== undefined && (
        <div className={guide.switcher + ' ' + tabs.tabs}>
          <ServiceTabs
            label={text('OrderStatus.Kind')}
            panel="status-services"
            kinds={options.kinds.map(tab)}
            selectedId={kindId}
            select={(id) => {
              if (id === kindId) return
              setKindId(id)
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
              label={text('OrderStatus.Service')}
              panel="status-list"
              kinds={[
                { id: -1, displayName: ui('Form.All'), code: '' },
                ...items.map(tab),
                { id: 0, displayName: text('OrderStatus.General'), code: '' }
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
        <DataList<OrderStatus>
          resourceKey="serv5-statuses"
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
              label={ui('Form.OrderStatus')}
              value={draft}
              onChange={setDraft}
              onSearch={search}
              loading={loading}
              onCreate={() => setEditing(null)}
              createDisabled={loading || !options || list.syncing || !!list.error}
            >
              <Select
                aria-label={text('OrderStatus.Level')}
                className={styles.level}
                popupMatchSelectWidth={180}
                labelRender={({ label, value }) => (
                  <>
                    <span className={styles.full}>{label}</span>
                    <span className={styles.short}>
                      {value === 0
                        ? text('OrderStatus.Short')
                        : value === 1
                          ? text('OrderStatus.One')
                          : text('OrderStatus.Two')}
                    </span>
                  </>
                )}
                options={[{ value: 0, label: text('OrderStatus.AllLevels') }, ...levels]}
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
