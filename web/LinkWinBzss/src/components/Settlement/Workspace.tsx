import PageTabs from '@shared/components/PageTabs'
import { getLanguage } from '@shared/i18n/languageStore'
import { useEffect, useState, type ReactNode } from 'react'
import { Button, Select, Space, Tooltip } from 'antd'
import { AuditOutlined, EditOutlined, EyeOutlined, SettingOutlined } from '@ant-design/icons'
import DataList, { type ListColumn } from '@shared/components/DataList'
import useMediaQuery from '@shared/components/useMediaQuery'
import { useFunctionAccess } from '@shared/useFunctionAccess'
import useLanguage from '@shared/i18n/useLanguage'
import { ApiError } from '@/api'
import { settlementList } from '@/api/Common/Settlement'
import type { OrderRow, Page, Side } from '@/types/Common/Settlement'
import { tr, statuses } from '@/i18n/settlement'
import Editor from './Editor'
import { settlementMode } from './access'
import Settings from './Settings'
import styles from './Workspace.module.css'

type Props = {
  side: Side
  columns: ListColumn<OrderRow>[]
  cardClassName: string
  card: (row: OrderRow) => ReactNode
}
export default function Workspace({ side, columns, card, cardClassName }: Props) {
  const { base, ui } = useLanguage()
  const mobile = useMediaQuery('(max-width: 767px)')
  const can = useFunctionAccess()
  const [query, setQuery] = useState({ page: 1, size: 20, status: 0, keyword: '' })
  const [data, setData] = useState<Page>({ rows: [], total: 0, rights: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [row, setRow] = useState<OrderRow>()
  const [config, setConfig] = useState(false)
  useEffect(() => {
    const ac = new AbortController()
    settlementList(side, query, ac.signal)
      .then((res) => {
        if (ac.signal.aborted) return
        if (!res.rows.length && query.page > 1) {
          setQuery({ ...query, page: query.page - 1 })
          return
        }
        setData(res)
        setError('')
      })
      .catch((e: unknown) => {
        if (ac.signal.aborted) return
        const fallback = tr('列表加载失败，请重新加载')
        if (e instanceof ApiError) {
          const message =
            e.message === getLanguage().ui('Message.RequestError') ? fallback : e.message
          setError(e.status >= 400 ? message + ' (HTTP ' + e.status + ')' : message)
        } else setError(fallback)
      })
      .finally(() => {
        if (!ac.signal.aborted) setLoading(false)
      })
    return () => ac.abort()
  }, [side, query, base])
  function search(p: Partial<typeof query>) {
    setLoading(true)
    setQuery({ ...query, page: 1, ...p })
  }
  const rights = data.rights.filter((op) => can(op))
  const actions = {
    edit: { label: ui('Button.Edit'), icon: <EditOutlined /> },
    review: { label: tr('审批'), icon: <AuditOutlined /> },
    view: { label: tr('查看'), icon: <EyeOutlined /> }
  }
  const settings = rights.includes('configure') && (
    <Button
      className={styles.settings}
      title={tr('计费设置')}
      aria-label={tr('计费设置')}
      data-action="configure"
      variant="filled"
      icon={<SettingOutlined aria-hidden />}
      onClick={() => setConfig(true)}
    >
      {mobile ? null : tr('设置')}
    </Button>
  )
  return (
    <>
      {side === 'AR' && (
        <PageTabs
          aria-label={tr('确认状态')}
          activeKey={String(query.status)}
          onChange={(key) => search({ status: Number(key) })}
          items={statuses.map((s, value) => ({ key: String(value), label: tr(s) }))}
          tabBarExtraContent={settings}
        />
      )}
      <DataList<OrderRow>
        controlsClassName={styles.controls}
        error={error}
        retry={() => search({ page: query.page })}
        stickyHeader
        columns={columns}
        cardClassName={cardClassName}
        cardContent={(item, actions) => (
          <>
            {card(item)}
            {actions}
          </>
        )}
        dataSource={data.rows}
        loading={loading}
        toolbar={
          side === 'AP' ? (
            <Space wrap>
              <Select
                style={{ minWidth: 120 }}
                value={query.status}
                onChange={(status) => search({ status })}
                options={statuses.map((s, value) => ({ value, label: tr(s) }))}
              />
              {settings}
            </Space>
          ) : undefined
        }
        actions={(item) => {
          const { label, icon } = actions[settlementMode(item.status, rights)]
          return (
            <Tooltip title={mobile ? null : label}>
              <Button
                type="text"
                size={mobile ? 'middle' : 'small'}
                aria-label={label}
                icon={icon}
                onClick={() => setRow(item)}
              >
                {mobile && label}
              </Button>
            </Tooltip>
          )
        }}
        onSearch={(keyword) => search({ keyword })}
        page={{
          current: query.page,
          size: query.size,
          total: data.total,
          onChange: (page, size) => search({ page, size })
        }}
      />
      {row && (
        <Editor
          side={side}
          row={row}
          rights={rights}
          close={(changed) => {
            setRow(undefined)
            if (changed) search({ page: query.page })
          }}
        />
      )}
      {config && <Settings side={side} close={() => setConfig(false)} />}
    </>
  )
}
