import { useRef, useState } from 'react'
import { message } from 'antd'
import DataList from '@shared/components/DataList'
import SearchBar from '@shared/components/SearchBar'
import useLanguage from '@shared/i18n/useLanguage'
import { api } from '@/api'
import { usePagedList } from '@/components/usePagedList'
import { useColumns } from './DesktopTable'
import MobileCards from './MobileCards'
import Editor from './Editor'
import { useLetter } from './useLetter'
import styles from './index.module.css'
import type { Row } from './types'

export default function ConsigneeNoPage() {
  const {
    ui,
    reference: { text }
  } = useLanguage()
  const queryButtonRef = useRef<HTMLButtonElement>(null)
  const {
    rows,
    total,
    page,
    pageSize,
    setPage,
    setPageSize,
    keyword,
    setKeyword,
    loading,
    error,
    refresh,
    syncPage,
    syncing
  } = usePagedList<Row>('/bzss/api/base/consignee-no')
  const [draft, setDraft] = useState(keyword)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [editing, setEditing] = useState<Row | null | undefined>(undefined)

  const { renderLetter, dialogs } = useLetter(syncPage)
  const columns = useColumns(renderLetter)
  function search(value: string) {
    setPage(1)
    setKeyword(value.trim())
  }
  async function remove(row: Row) {
    try {
      await api(`/bzss/api/base/consignee-no/${row.id}`, { method: 'DELETE' })
      message.success(ui('Message.Deleted'))
      syncPage()
    } catch (error) {
      message.error(error instanceof Error ? error.message : ui('Message.DeleteFailed'))
    }
  }

  return (
    <section className={styles.page} aria-label={text('ConsigneeNo.Manage')}>
      <DataList<Row>
        resourceKey="consignee-no"
        dataSource={rows}
        columns={columns}
        loading={loading}
        error={error}
        retry={refresh}
        interactionBlocked={loading || syncing}
        focusReturnRef={queryButtonRef}
        filters={
          <SearchBar
            singleRow
            value={draft}
            onChange={setDraft}
            queryRef={queryButtonRef}
            onSearch={search}
            onReset={() => search('')}
            onCreate={() => setEditing(null)}
            createDisabled={loading || syncing}
          />
        }
        selectedId={selectedId}
        onSelect={setSelectedId}
        onEdit={setEditing}
        onDelete={remove}
        cardClassName={styles.card}
        cardLabel={(row) => row.authzNo}
        cardContent={(row, actions) => (
          <MobileCards row={row} letter={renderLetter(row)} actions={actions} />
        )}
        page={{
          current: page,
          size: pageSize,
          total,
          onChange: (next, size) => {
            setPageSize(size)
            setPage(size === pageSize ? next : 1)
          }
        }}
      />
      {editing !== undefined && (
        <Editor
          editing={editing}
          onClose={() => setEditing(undefined)}
          onSaved={() => syncPage()}
        />
      )}
      {dialogs}
    </section>
  )
}
