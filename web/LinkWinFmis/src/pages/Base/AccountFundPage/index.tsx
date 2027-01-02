import PageTabs from '@shared/components/PageTabs'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { message } from 'antd'
import DataList from '@shared/components/DataList'
import SearchBar from '@shared/components/SearchBar'
import { useListState } from '@shared/hooks/ListHistory'
import useLanguage from '@shared/i18n/useLanguage'
import { ApiError } from '@/api'
import { accountFundPath, deleteAccountFund } from '@/api/Base/AccountFund'
import { useFundText } from '@/i18n/fund'
import { choicesFor, type Choice } from '@/types/Base/AccountFund'
import { loadChoices } from '@/api/Base/AccountFund'
import { usePagedList } from '@/components/usePagedList'
import type { AccountFund } from '@/types/Base/AccountFund'
import { useFundColumns } from './DesktopTable'
import MobileCards from './MobileCards'
import Editor from './Editor'
import styles from './index.module.css'

export default function AccountFundPage() {
  const { ui, langCode } = useLanguage()
  const text = useFundText()
  const [accountType, setAccountType] = useListState<number | undefined>(
    'account-fund:type',
    undefined
  )
  const list = usePagedList<AccountFund>(
    accountFundPath,
    accountType !== undefined ? 'accountType=' + accountType : ''
  )
  const [draft, setDraft] = useState(list.keyword)
  const [editing, setEditing] = useState<AccountFund | null>()
  const [choices, setChoices] = useState<Choice[]>([])
  const [revision, retry] = useState(0)
  const [failed, setFailed] = useState(false)
  const [pending, setPending] = useState(true)
  const queryRef = useRef<HTMLButtonElement>(null)
  const navigate = useNavigate()
  useEffect(() => {
    const controller = new AbortController()
    void loadChoices(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setChoices(data)
      })
      .catch((e: unknown) => {
        if (controller.signal.aborted) return
        if (e instanceof ApiError && e.status === 401) void navigate('/login', { replace: true })
        else setFailed(true)
      })
      .finally(() => {
        if (!controller.signal.aborted) setPending(false)
      })
    return () => controller.abort()
  }, [revision, langCode, navigate])
  const columns = useFundColumns(choices)
  const loading = list.loading || pending
  const error = list.error || (failed ? ui('Message.LoadRetry') : null)
  async function handleDelete(row: AccountFund) {
    try {
      await deleteAccountFund(row)
      message.success(ui('Message.Deleted'))
      list.syncPage()
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) void navigate('/login', { replace: true })
      else message.error(e instanceof ApiError ? e.message : ui('Message.DeleteRetry'))
    }
  }

  return (
    <section className={styles.page} aria-label={text('Title')}>
      <PageTabs
        aria-label={text('accountType')}
        activeKey={accountType?.toString() ?? 'all'}
        items={[
          { key: 'all', label: ui('Form.All') },
          ...choicesFor(choices, 'accountType').map(({ value, label }) => ({
            key: String(value),
            label
          }))
        ]}
        onChange={(key) => {
          setAccountType(key === 'all' ? undefined : Number(key))
          list.setPage(1)
          if (draft.trim() !== list.keyword) list.search(draft)
        }}
      />
      <DataList<AccountFund>
        resourceKey={accountFundPath}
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
          if (failed) {
            setFailed(false)
            setPending(true)
            retry((n) => n + 1)
          }
          if (list.error) list.refresh()
        }}
        interactionBlocked={loading || !!error || list.syncing}
        focusReturnRef={queryRef}
        filters={
          <SearchBar
            compact
            queryRef={queryRef}
            label={text('Title')}
            loading={loading}
            value={draft}
            onChange={setDraft}
            onSearch={list.search}
            onCreate={() => setEditing(null)}
            createDisabled={loading || !!error || list.syncing}
          />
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
          choices={choices}
          defaultType={accountType}
          onClose={() => setEditing(undefined)}
          onSaved={() => list.syncPage()}
        />
      )}
    </section>
  )
}
