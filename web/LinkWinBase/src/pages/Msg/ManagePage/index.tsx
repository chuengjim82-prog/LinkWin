import QueryButton from '@shared/components/QueryButton'
import ResetButton from '@shared/components/ResetButton'
import { useEffect, useState } from 'react'
import { Button, DatePicker, Form, Input, Select, Space } from 'antd'
import type { Dayjs } from 'dayjs'
import { wallToUtc } from '@shared/timeZone'
import DataList from '@shared/components/DataList'
import { useFunctionAccess } from '@shared/useFunctionAccess'
import { usePageTitle } from '@/branding'
import { apps, history } from '@/api/Msg/Manage'
import type { Choice, Sent, Query, Page } from '@/types/Msg/Manage'
import { useText, options } from './labels'
import { desktopColumns } from './DesktopTable'
import MobileCards from './MobileCards'
import Details from './Details'
import Compose from './Compose'
import styles from './index.module.css'

type Filters = Omit<Query, 'page' | 'size' | 'start' | 'end'> & { range?: [Dayjs, Dayjs] }
export default function ManagePage() {
  const t = useText()
  usePageTitle(t('page'))
  const can = useFunctionAccess()
  const [form] = Form.useForm<Filters>()
  const [query, load] = useState<Query>({ page: 1, size: 20 })
  const [loaded, setLoaded] = useState<Query>()
  const [data, set] = useState<Page<Sent>>({ items: [], total: 0 })
  const [choices, setApps] = useState<Choice[]>([])
  const [failed, fail] = useState(false)
  const [detail, show] = useState<{ row: Sent; tab: string }>()
  const [mode, compose] = useState<'publish' | 'notify'>()
  const all = [{ value: 0, label: t('global') }, ...choices]
  const app = (id: number) => all.find((a) => a.value === id)?.label ?? '#' + id
  useEffect(() => {
    const c = new AbortController()
    void Promise.all([history(query, c.signal), apps(c.signal)])
      .then(([result, list]) => {
        if (!c.signal.aborted) {
          set(result)
          setApps(list)
          fail(false)
        }
      })
      .catch(() => {
        if (!c.signal.aborted) fail(true)
      })
      .finally(() => {
        if (!c.signal.aborted) setLoaded(query)
      })
    return () => c.abort()
  }, [query])
  function search({ range, ...values }: Filters) {
    const dates = range
      ? {
          start: wallToUtc(range[0].format('YYYY-MM-DD') + ' 00:00:00'),
          end: wallToUtc(range[1].add(1, 'day').format('YYYY-MM-DD') + ' 00:00:00')
        }
      : {}
    load({ ...values, ...dates, page: 1, size: query.size })
  }
  const filters = (
    <Form<Filters> form={form} onFinish={search} className={styles.filters ?? ''}>
      <Form.Item name="appsId" noStyle>
        <Select allowClear aria-label={t('app')} placeholder={t('app')} options={all} />
      </Form.Item>
      <Form.Item name="kind" noStyle>
        <Select
          allowClear
          aria-label={t('kind')}
          placeholder={t('kind')}
          options={options(t, 'type', 5)}
        />
      </Form.Item>
      <Form.Item name="priority" noStyle>
        <Select
          allowClear
          aria-label={t('priority')}
          placeholder={t('priority')}
          options={options(t, 'p', 3)}
        />
      </Form.Item>
      <Form.Item name="range" noStyle>
        <DatePicker.RangePicker placeholder={[t('start'), t('end')]} />
      </Form.Item>
      <Form.Item name="receiver" noStyle>
        <Input allowClear maxLength={100} placeholder={t('receiver')} />
      </Form.Item>
      <Form.Item name="keyword" noStyle>
        <Input allowClear maxLength={200} placeholder={t('keyword')} />
      </Form.Item>
      <QueryButton />
      <ResetButton
        onClick={() => {
          form.resetFields()
          search({})
        }}
      />
    </Form>
  )
  const open = (row: Sent, tab = 'content') => show({ row, tab })
  return (
    <section className={styles.page} aria-label={t('page')}>
      <DataList<Sent>
        stickyHeader
        columns={desktopColumns(t, app, open)}
        dataSource={data.items}
        loading={loaded !== query}
        error={failed ? t('error') : null}
        retry={() => load({ ...query })}
        filters={filters}
        toolbar={
          can('send') ? (
            <Space wrap>
              <Button disabled={!choices.length} onClick={() => compose('publish')}>
                {t('publish')}
              </Button>
              <Button disabled={!choices.length} type="primary" onClick={() => compose('notify')}>
                {t('notify')}
              </Button>
            </Space>
          ) : null
        }
        cardClassName={styles.card ?? ''}
        cardContent={(row, actions) => (
          <MobileCards row={row} app={app(row.appsId)} actions={actions} />
        )}
        actionWidth={205}
        actions={(row) => (
          <Space wrap>
            <Button size="small" onClick={() => open(row)}>
              {t('details')}
            </Button>
            <Button size="small" onClick={() => open(row, 'receivers')}>
              {t('receivers')}
            </Button>
          </Space>
        )}
        page={{
          current: query.page,
          size: query.size,
          total: data.total,
          onChange: (page, size) => load({ ...query, page, size })
        }}
      />
      {detail && <Details {...detail} app={app(detail.row.appsId)} close={() => show(undefined)} />}
      {mode && (
        <Compose
          apps={all}
          announcement={mode === 'publish'}
          close={() => compose(undefined)}
          done={() => {
            compose(undefined)
            form.resetFields()
            search({})
          }}
        />
      )}
    </section>
  )
}
