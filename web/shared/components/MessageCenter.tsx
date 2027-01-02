import { BellOutlined, DeleteOutlined, ReloadOutlined } from '@ant-design/icons'
import {
  Alert,
  Badge,
  Button,
  Card,
  Drawer,
  Empty,
  Flex,
  Pagination,
  Popconfirm,
  Spin,
  Tabs,
  Tag,
  Typography,
  message
} from 'antd'
import { useEffect, useState } from 'react'
import { sso } from '@/sso'
import { useNavigate } from '@/messageNavigation'
import useLanguage from '../i18n/useLanguage'
import { formatInstant } from '../timeZone'
import { masarLabels } from './masarLabels'

type Item = {
  id: number
  appsId: number
  msgCode: string
  msgTypei: number
  priorityi: number
  title: string
  content: string
  bizNo?: string
  payload?: string
  routePath?: string
  beginAt: string
  isRead: boolean
  isHandled: boolean
}
type Page = { rows: Item[]; total: number }
const size = 10

function masar(item: Item) {
  if (!item.msgCode.startsWith('Order.Masar.') || !item.payload) return
  try {
    return JSON.parse(item.payload) as { bill: string; seenAt?: string; deadlineAt?: string }
  } catch {
    return
  }
}

export default function MessageCenter() {
  const { base, t, rtl } = useLanguage()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [count, setCount] = useState(0)
  const [filter, setFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [result, setResult] = useState<Page>()
  const [error, setError] = useState(false)
  const [busy, setBusy] = useState(false)
  const [revision, refresh] = useState(0)
  const reload = () => refresh((n) => n + 1)
  function tr(key: string, zh: string, en: string, ar: string) {
    return t('Msg.Center', key, base === 'ar' ? ar : base === 'en' ? en : zh)
  }
  const title = tr('Title', '消息中心', 'Messages', 'مركز الرسائل')
  const unread = tr('Unread', '未读', 'Unread', 'غير مقروء')
  const todo = tr('Todo', '待办', 'To-do', 'المهام')
  const alert = tr('Alert', '预警', 'Alerts', 'التنبيهات')
  const failed = tr(
    'Failed',
    '消息加载失败，请重试',
    'Could not load messages. Retry.',
    'تعذر تحميل الرسائل، حاول مجدداً'
  )
  const remove = tr('Remove', '删除消息', 'Delete message', 'حذف الرسالة')
  const types = [
    '',
    tr('System', '系统', 'System', 'النظام'),
    tr('Business', '业务', 'Business', 'الأعمال'),
    todo,
    alert,
    tr('Announcement', '公告', 'Announcement', 'إعلان')
  ]
  useEffect(() => {
    const timer = setInterval(() => {
      if (!document.hidden) refresh((n) => n + 1)
    }, 60000)
    const focus = () => refresh((n) => n + 1)
    window.addEventListener('focus', focus)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', focus)
    }
  }, [])
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    void sso
      .inbox('/unread-count', false, signal)
      .then((data) => {
        if (!signal.aborted && typeof data === 'number') setCount(data)
      })
      .catch(() => {
        /* Keep the last count until the next poll. */
      })
    if (open) {
      void sso
        .inbox('?filter=' + filter + '&page=' + page + '&size=' + size, false, signal)
        .then((value) => {
          if (signal.aborted) return
          const data = value as Page
          if (!Array.isArray(data?.rows)) throw new Error()
          if (!data.rows.length && page > 1) {
            setPage(page - 1)
            return
          }
          setResult(data)
          setError(false)
        })
        .catch(() => {
          if (!signal.aborted) setError(true)
        })
    }
    return () => controller.abort()
  }, [open, filter, page, revision])
  async function change(path: string, route?: string) {
    setBusy(true)
    try {
      if (path && (await sso.inbox('/' + path, true)) !== true) throw new Error()
      reload()
      if (route && /^\/[a-zA-Z0-9_-]+(\/[a-zA-Z0-9_-]+)*(\?[a-zA-Z0-9_=&-]+)?$/.test(route)) {
        setOpen(false)
        void navigate(route)
      }
    } catch {
      message.error(
        tr(
          'ChangeFailed',
          '操作失败，请刷新后重试',
          'Action failed. Refresh and retry.',
          'فشلت العملية، حدّث الصفحة وحاول مجدداً'
        )
      )
      reload()
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <Button
        type="text"
        icon={
          <Badge count={count} size="small" offset={[1, -1]}>
            <BellOutlined />
          </Badge>
        }
        aria-label={title}
        title={title}
        onClick={() => {
          setResult(undefined)
          setError(false)
          setOpen(true)
        }}
      />
      <Drawer
        open={open}
        title={title}
        placement={rtl ? 'left' : 'right'}
        size="min(460px, 100vw)"
        onClose={() => setOpen(false)}
        extra={
          <Flex align="center">
            <Button type="link" disabled={!count || busy} onClick={() => void change('read-all')}>
              {tr('AllRead', '全部已读', 'Mark all read', 'قراءة الكل')}
            </Button>
            <Button
              type="text"
              aria-label={tr('Refresh', '刷新', 'Refresh', 'تحديث')}
              icon={<ReloadOutlined />}
              onClick={reload}
            />
          </Flex>
        }
      >
        <Tabs
          activeKey={filter}
          onChange={(key) => {
            setFilter(key)
            setPage(1)
            setResult(undefined)
            setError(false)
          }}
          items={[
            { key: 'all', label: tr('All', '全部', 'All', 'الكل') },
            { key: 'unread', label: unread },
            { key: 'todo', label: todo },
            { key: 'alert', label: alert }
          ]}
        />
        {error ? (
          <Alert type="error" title={failed} />
        ) : !result ? (
          <Spin />
        ) : !result.rows.length ? (
          <Empty description={tr('Empty', '暂无消息', 'No messages', 'لا رسائل')} />
        ) : (
          <Flex vertical gap="small">
            {result.rows.map((item) => {
              const info = masar(item)
              const code = item.msgCode.slice('Order.Masar.'.length)
              const labels = info && masarLabels[code]
              const read = item.id + '/read'
              return (
                <Card key={item.id} size="small" style={{ overflowWrap: 'anywhere' }}>
                  <Flex vertical gap="small">
                    <Flex wrap align="center" gap="small">
                      {!item.isRead && <Badge status="processing" text={unread} />}
                      <Tag>{types[item.msgTypei]}</Tag>
                      {item.priorityi > 1 && (
                        <Tag color={item.priorityi === 3 ? 'error' : 'warning'}>
                          {item.priorityi === 3
                            ? tr('Urgent', '紧急', 'Urgent', 'عاجلة')
                            : tr('Important', '重要', 'Important', 'مهمة')}
                        </Tag>
                      )}
                      {item.isHandled && (
                        <Tag color="success">
                          {tr('Handled', '已处理', 'Handled', 'تمت المعالجة')}
                        </Tag>
                      )}
                      <Typography.Text type="secondary">
                        {formatInstant(item.beginAt)}
                      </Typography.Text>
                    </Flex>
                    <Typography.Text strong>
                      {info ? (
                        <bdi>
                          MASAR · {item.bizNo} · {info.bill}
                        </bdi>
                      ) : (
                        item.title
                      )}
                    </Typography.Text>
                    <div style={{ whiteSpace: 'pre-wrap' }}>
                      {labels ? tr('Masar' + code, ...labels) : item.content}
                    </div>
                    {info?.seenAt && (
                      <div>
                        {formatInstant(info.seenAt)} ·{' '}
                        {tr('Deadline', '截止', 'Due', 'الموعد النهائي')}{' '}
                        {info.deadlineAt && formatInstant(info.deadlineAt)}
                      </div>
                    )}
                    <Flex wrap gap="small" align="center">
                      {item.routePath && item.appsId > 0 && (
                        <Button
                          type="primary"
                          size="small"
                          disabled={busy}
                          onClick={() => void change(item.isRead ? '' : read, item.routePath)}
                        >
                          {tr('Open', '查看详情', 'Open', 'عرض التفاصيل')}
                        </Button>
                      )}
                      {!item.isRead && (
                        <Button size="small" disabled={busy} onClick={() => void change(read)}>
                          {tr('Read', '标为已读', 'Mark read', 'تحديد كمقروء')}
                        </Button>
                      )}
                      {!item.isHandled && [3, 4].includes(item.msgTypei) && (
                        <Button
                          size="small"
                          disabled={busy}
                          onClick={() => void change(item.id + '/handle')}
                        >
                          {tr('Handle', '标为已处理', 'Mark handled', 'تحديد كمعالجة')}
                        </Button>
                      )}
                      <Popconfirm
                        title={remove + '?'}
                        onConfirm={() => change(item.id + '/delete')}
                      >
                        <Button
                          danger
                          type="text"
                          size="small"
                          disabled={busy}
                          aria-label={remove}
                          icon={<DeleteOutlined />}
                        />
                      </Popconfirm>
                    </Flex>
                  </Flex>
                </Card>
              )
            })}
            <Pagination
              simple
              current={page}
              pageSize={size}
              total={result.total}
              hideOnSinglePage
              showSizeChanger={false}
              onChange={(n) => {
                setResult(undefined)
                setPage(n)
              }}
            />
          </Flex>
        )}
      </Drawer>
    </>
  )
}
