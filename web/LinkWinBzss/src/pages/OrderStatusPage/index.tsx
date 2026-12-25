import { useStatusLanguage } from './options'
import { useRef, useState } from 'react'
import { Select } from 'antd'
import SearchBar from '@shared/components/SearchBar'
import DataList from '@shared/components/DataList'
import type { OrderStatus } from '@/types/orderStatus'
import Editor from './Editor'
import MobileCards from './MobileCards'
import { useStatusColumns } from './DesktopTable'
import useOrderStatuses from './useOrderStatuses'
import styles from './index.module.css'

export default function OrderStatusPage() {
  const { ui, text, levels } = useStatusLanguage()
  const queryRef = useRef<HTMLButtonElement>(null)
  const [draft, setDraft] = useState('')
  const {
    list,
    level,
    setLevel,
    editing,
    setEditing,
    options,
    error,
    setError,
    setAttempt,
    handleDelete
  } = useOrderStatuses()
  const loading = list.loading || (!options && !error)
  function search(keyword: string) {
    list.setPage(1)
    list.setKeyword(keyword.trim())
  }
  const columns = useStatusColumns(options)
  return (
    <section className={styles.page} aria-label={ui('Form.OrderStatus')}>
      <DataList<OrderStatus>
        resourceKey="order-statuses"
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
      {editing !== undefined && options && (
        <Editor
          row={editing}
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
