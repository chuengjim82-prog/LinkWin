import { useEffect, useState } from 'react'
import { Alert, Button, Descriptions, Drawer, Empty, Pagination, Space, Spin, Tabs } from 'antd'
import { formatInstant } from '@shared/timeZone'
import { receivers } from '@/api/Msg/Manage'
import type { Sent, Receiver, Page } from '@/types/Msg/Manage'
import { useText } from './labels'
import styles from './index.module.css'

function Recipients({ id }: { id: number }) {
  const t = useText()
  const [page, go] = useState(1)
  const [data, set] = useState<Page<Receiver>>()
  const [failed, fail] = useState(false)
  const [revision, retry] = useState(0)
  useEffect(() => {
    const c = new AbortController()
    void receivers(id, page, c.signal)
      .then((v) => {
        if (!c.signal.aborted) set(v)
      })
      .catch(() => {
        if (!c.signal.aborted) fail(true)
      })
    return () => c.abort()
  }, [id, page, revision])
  if (failed)
    return (
      <Alert
        type="error"
        title={t('error')}
        action={
          <Button
            onClick={() => {
              fail(false)
              retry((n) => n + 1)
            }}
          >
            {t('retry')}
          </Button>
        }
      />
    )
  if (!data) return <Spin />
  if (!data.items.length) return <Empty />
  const state = (flag: boolean, time?: string) =>
    flag ? (time ? formatInstant(time) : '✓') : t('no')
  return (
    <>
      <Pagination
        simple
        hideOnSinglePage
        showSizeChanger={false}
        pageSize={10}
        current={page}
        total={data.total}
        onChange={(n) => {
          set(undefined)
          go(n)
        }}
      />
      {data.items.map((r) => (
        <div className={styles.card} key={r.id}>
          <strong>
            #{r.id} {r.nickName} {r.userName}
          </strong>
          <div>
            {t('read')} · {state(r.isRead, r.readAt)}
          </div>
          <div>
            {t('handled')} · {state(r.isHandled, r.handledAt)}
          </div>
          <div>
            {t('removed')} · {state(r.isDeleted, r.deleteTime)}
          </div>
        </div>
      ))}
    </>
  )
}
export default function Details({
  row,
  app,
  tab,
  close
}: {
  row: Sent
  app: string
  tab: string
  close: () => void
}) {
  const t = useText()
  const info = (
    <Space orientation="vertical" className={styles.body ?? ''}>
      <strong>{row.title}</strong>
      <div>{row.content}</div>
      <Descriptions
        column={1}
        size="small"
        items={[
          { key: 'app', label: t('app'), children: app },
          {
            key: 'kind',
            label: t('kind'),
            children: t('type' + row.msgTypei) + ' · ' + t('p' + row.priorityi)
          },
          { key: 'code', label: t('code'), children: row.msgCode },
          {
            key: 'biz',
            label: t('biz'),
            children: [row.bizNo, row.bizTable, row.bizId].filter(Boolean).join(' · ') || '—'
          },
          { key: 'sender', label: t('sender'), children: row.sender },
          { key: 'time', label: t('time'), children: formatInstant(row.createTime) },
          {
            key: 'valid',
            label: t('valid'),
            children:
              formatInstant(row.beginAt) +
              ' – ' +
              (row.expireAt ? formatInstant(row.expireAt) : t('forever'))
          }
        ]}
      />
    </Space>
  )
  return (
    <Drawer open onClose={close} size="min(580px, 100vw)" title={t('page') + ' #' + row.id}>
      <Tabs
        defaultActiveKey={tab}
        items={[
          { key: 'content', label: t('content'), children: info },
          {
            key: 'receivers',
            label: t('receivers') + ' (' + row.recipients + ')',
            children: <Recipients id={row.id} />
          }
        ]}
      />
    </Drawer>
  )
}
