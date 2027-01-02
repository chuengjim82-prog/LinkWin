import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Select, message } from 'antd'
import DataList from '@shared/components/DataList'
import SearchBar from '@shared/components/SearchBar'
import { useListState } from '@shared/hooks/ListHistory'
import useLanguage from '@shared/i18n/useLanguage'
import { ApiError } from '@/api'
import { podPortPath, deletePodPort } from '@/api/Base/PodPort'
import { useCountries } from '@/components/CountrySelect'
import { usePagedList } from '@/components/usePagedList'
import type { PodPort } from '@/types/Base/PodPort'
import { usePortColumns } from './DesktopTable'
import MobileCards from './MobileCards'
import Editor from './Editor'
import styles from './index.module.css'

export default function PodPortPage() {
  const {
    ui,
    reference: { text }
  } = useLanguage()
  const [countryId, setCountryId] = useListState<number | undefined>('pod-port:country', undefined)
  const list = usePagedList<PodPort>(podPortPath, countryId ? 'countryId=' + countryId : '')
  const [draft, setDraft] = useState(list.keyword)
  const [editing, setEditing] = useState<PodPort | null>()
  const countries = useCountries(true)
  const queryRef = useRef<HTMLButtonElement>(null)
  const navigate = useNavigate()

  const columns = usePortColumns(countries.options ?? [])
  const loading = list.loading || (!countries.options && !countries.error)
  const error = list.error || countries.error

  async function handleDelete(row: PodPort) {
    try {
      await deletePodPort(row.id)
      message.success(ui('Message.Deleted'))
      list.syncPage()
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) void navigate('/login', { replace: true })
      else if (
        e instanceof ApiError &&
        e.matches('DischargeInUse', '该卸货港口已被派送路线引用，不能删除、停用或更换国家')
      )
        message.error(text('DlvRoute.PortInUse'))
      else message.error(e instanceof ApiError ? e.message : ui('Message.DeleteRetry'))
    }
  }

  return (
    <section className={styles.page} aria-label={text('PodPort.Title')}>
      <DataList<PodPort>
        resourceKey={podPortPath}
        columns={columns}
        stickyHeader
        dataSource={list.rows}
        cardClassName={styles.card}
        cardContent={(row, actions) => (
          <MobileCards row={row} columns={columns} actions={actions} />
        )}
        loading={loading}
        error={error}
        retry={() => {
          if (countries.error) countries.retry()
          if (list.error) list.refresh()
        }}
        interactionBlocked={loading || !!error || list.syncing}
        focusReturnRef={queryRef}
        filters={
          <SearchBar
            compact
            queryRef={queryRef}
            label={text('PodPort.Title')}
            loading={loading}
            value={draft}
            onChange={setDraft}
            onSearch={list.search}
            onCreate={() => setEditing(null)}
            createDisabled={loading || !!error || list.syncing}
          >
            <Select
              allowClear
              className={styles.country}
              aria-label={text('PodPort.countryId')}
              placeholder={text('PodPort.AllCountries')}
              options={countries.options}
              showSearch={{ optionFilterProp: 'search' }}
              value={countryId}
              onChange={(value: number | undefined) => {
                setCountryId(value)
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
      {editing !== undefined && (
        <Editor
          row={editing}
          countries={countries}
          defaultCountry={countryId}
          onClose={() => setEditing(undefined)}
          onSaved={() => list.syncPage()}
        />
      )}
    </section>
  )
}
