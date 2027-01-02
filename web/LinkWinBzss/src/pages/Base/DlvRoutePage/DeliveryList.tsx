import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Select, message } from 'antd'
import DataList, { type ListColumn } from '@shared/components/DataList'
import SearchBar from '@shared/components/SearchBar'
import { useListState } from '@shared/hooks/ListHistory'
import useLanguage from '@shared/i18n/useLanguage'
import { ApiError } from '@/api'
import { usePagedList } from '@/components/usePagedList'
import styles from './index.module.css'

type Props<T> = {
  path: string
  title: string
  filterKey: 'countryId' | 'dlvRouteId'
  filterLabel: string
  placeholder: string
  lookup: {
    options: { value: number; label: string; search: string }[] | undefined
    error: string
    retry: () => void
  }
  columns: ListColumn<T>[]
  card: (row: T, actions: ReactNode) => ReactNode
  editor: (
    props: { row: T | null; onClose: () => void; onSaved: () => void },
    filterId: number | undefined
  ) => ReactNode
  remove: (id: number) => Promise<void>
  onChanged?: () => void
  revision?: number
}

export default function DeliveryList<T extends { id: number }>({
  path,
  title,
  filterKey,
  filterLabel,
  placeholder,
  lookup,
  columns,
  card,
  editor,
  remove,
  onChanged,
  revision
}: Props<T>) {
  const { ui } = useLanguage()
  const [selected, setSelected] = useListState<number | undefined>('filter:' + path, undefined)
  const filterId =
    lookup.options && !lookup.options.some((x) => x.value === selected) ? undefined : selected
  const list = usePagedList<T>(path, filterId ? filterKey + '=' + filterId : '')
  const [draft, setDraft] = useState(list.keyword)
  const [editing, setEditing] = useState<T | null>()
  const queryRef = useRef<HTMLButtonElement>(null)
  const navigate = useNavigate()
  const loading = list.loading || (!lookup.options && !lookup.error)
  const error = list.error || lookup.error
  const previous = useRef(revision)
  const { refresh } = list
  useEffect(() => {
    if (previous.current === revision) return
    previous.current = revision
    refresh()
  }, [revision, refresh])
  useEffect(() => {
    if (selected !== filterId) setSelected(filterId)
  }, [selected, filterId, setSelected])

  function changed() {
    list.syncPage()
    onChanged?.()
  }

  async function handleDelete(row: T) {
    try {
      await remove(row.id)
      message.success(ui('Message.Deleted'))
      changed()
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) void navigate('/login', { replace: true })
      else message.error(e instanceof ApiError ? e.message : ui('Message.DeleteRetry'))
    }
  }

  return (
    <section className={styles.page} aria-label={title}>
      <DataList<T>
        resourceKey={path}
        columns={columns}
        stickyHeader
        dataSource={list.rows}
        cardClassName={styles.card}
        cardContent={card}
        loading={loading}
        error={error}
        retry={() => {
          if (lookup.error) lookup.retry()
          if (list.error) list.refresh()
        }}
        interactionBlocked={loading || !!error || list.syncing}
        focusReturnRef={queryRef}
        filters={
          <SearchBar
            compact
            queryRef={queryRef}
            label={title}
            loading={loading}
            value={draft}
            onChange={setDraft}
            onSearch={list.search}
            onCreate={() => setEditing(null)}
            createDisabled={loading || !!error || list.syncing}
          >
            <Select
              allowClear
              className={styles.filter}
              aria-label={filterLabel}
              placeholder={placeholder}
              options={lookup.options}
              showSearch={{ optionFilterProp: 'search' }}
              value={filterId}
              onChange={(value: number | undefined) => {
                setSelected(value)
                list.setPage(1)
                if (draft.trim() !== list.keyword) list.search(draft)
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
      {editing !== undefined &&
        editor({ row: editing, onClose: () => setEditing(undefined), onSaved: changed }, filterId)}
    </section>
  )
}
