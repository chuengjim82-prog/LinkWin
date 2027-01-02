import PageTabs from '@shared/components/PageTabs'
import useMediaQuery from '@shared/components/useMediaQuery'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { message } from 'antd'
import {
  AppstoreOutlined,
  GlobalOutlined,
  SendOutlined,
  TruckOutlined,
  EnvironmentOutlined
} from '@ant-design/icons'
import type { ReactNode } from 'react'
import DataList from '@shared/components/DataList'
import SearchBar from '@shared/components/SearchBar'
import { useListState } from '@shared/hooks/ListHistory'
import useLanguage from '@shared/i18n/useLanguage'
import { ApiError } from '@/api'
import { custPortPath, deleteCustPort } from '@/api/Base/CustPort'
import { loadPortTypes } from '@/api/Basc/Option'
import { useCountries } from '@/components/CountrySelect'
import { usePagedList } from '@/components/usePagedList'
import type { CustPort } from '@/types/Base/CustPort'
import type { OptionItem } from '@/types/Basc/Option'
import { usePortColumns } from './DesktopTable'
import MobileCards from './MobileCards'
import Editor from './Editor'
import styles from './index.module.css'

const typeIcons: Record<string, ReactNode> = {
  SeaPort: <GlobalOutlined aria-hidden />,
  AirPort: <SendOutlined aria-hidden />,
  LandPort: <TruckOutlined aria-hidden />
}

export default function CustPortPage() {
  const {
    langCode,
    defaultCode,
    ui,
    reference: { text }
  } = useLanguage()
  const narrow = useMediaQuery('(max-width: 420px)')
  const [portType, setPortType] = useListState('cust-port:type', '')
  const list = usePagedList<CustPort>(
    custPortPath,
    portType ? new URLSearchParams({ portType }).toString() : ''
  )
  const [draft, setDraft] = useState(list.keyword)
  const [editing, setEditing] = useState<CustPort | null>()
  const [types, setTypes] = useState<OptionItem[]>()
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const countries = useCountries(true)
  const queryRef = useRef<HTMLButtonElement>(null)
  const navigate = useNavigate()

  useEffect(() => {
    const ctrl = new AbortController()
    loadPortTypes(ctrl.signal)
      .then((items) => {
        if (!ctrl.signal.aborted) setTypes(items)
      })
      .catch((e) => {
        if (ctrl.signal.aborted) return
        if (e instanceof ApiError && e.status === 401) void navigate('/login', { replace: true })
        else setFailed(true)
      })
    return () => ctrl.abort()
  }, [attempt, navigate])
  const options = (types ?? []).map(({ itemCode, names, displayName }) => ({
    value: itemCode,
    label: names?.[langCode] || names?.[defaultCode] || names?.zh || displayName || itemCode
  }))
  const columns = usePortColumns(countries.options ?? [], options)
  const loading = list.loading || (!types && !failed) || (!countries.options && !countries.error)
  const typeError = failed
    ? ui('Message.LoadFailed')
    : types?.length === 0
      ? text('CustPort.NoTypes')
      : ''
  const error = list.error || countries.error || typeError

  const { search } = list

  async function handleDelete(row: CustPort) {
    try {
      await deleteCustPort(row.id)
      message.success(ui('Message.Deleted'))
      list.syncPage()
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) void navigate('/login', { replace: true })
      else if (
        e instanceof ApiError &&
        e.matches('PortInUse', '该清关口岸已被授权码或提单引用，无法删除')
      )
        message.error(text('CustPort.InUse'))
      else message.error(e instanceof ApiError ? e.message : ui('Message.DeleteRetry'))
    }
  }

  return (
    <section className={styles.page} aria-label={text('CustPort.Title')}>
      <PageTabs
        aria-label={text('CustPort.portType')}
        activeKey={portType || 'all'}
        items={[
          {
            key: 'all',
            label: text('CustPort.AllTypes'),
            icon: narrow ? null : <AppstoreOutlined aria-hidden />
          },
          ...options.map((option) => ({
            key: option.value,
            label: option.label,
            icon: narrow ? null : (typeIcons[option.value] ?? <EnvironmentOutlined aria-hidden />)
          }))
        ]}
        onChange={(value) => {
          setPortType(value === 'all' ? '' : value)
          search(draft)
        }}
      />
      <DataList<CustPort>
        resourceKey={custPortPath}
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
          if (typeError) {
            setFailed(false)
            setTypes(undefined)
            setAttempt((a) => a + 1)
          }
          if (countries.error) countries.retry()
          if (list.error) list.refresh()
        }}
        interactionBlocked={loading || !!error || list.syncing}
        focusReturnRef={queryRef}
        filters={
          <SearchBar
            compact
            queryRef={queryRef}
            label={text('CustPort.Title')}
            loading={loading}
            value={draft}
            onChange={setDraft}
            onSearch={search}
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
          countries={countries}
          options={options}
          defaultType={portType}
          onClose={() => setEditing(undefined)}
          onSaved={() => list.syncPage()}
        />
      )}
    </section>
  )
}
