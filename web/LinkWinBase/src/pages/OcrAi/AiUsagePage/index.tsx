import { formatInstant } from '@shared/timeZone'
import { useCallback } from 'react'
import { Button, InputNumber, DatePicker } from 'antd'
import dayjs from 'dayjs'
import DataList from '@shared/components/DataList'
import SearchBar from '@shared/components/SearchBar'
import { usePageTitle } from '@/branding'
import { useAiList } from '@/components/OcrAi/useAiList'
import { useAiText, amount } from '@/components/OcrAi/useAiText'
import { useLookup } from '@/components/OcrAi/useLookup'
import { list, summary } from '@/api/OcrAi/AiUsage'
import { useColumns } from './DesktopTable'
import MobileCards from './MobileCards'
import styles from './index.module.css'

export default function AiUsagePage() {
  const { text, ui, timeZone } = useAiText()
  const loadCalls = useCallback(
    (q: Parameters<typeof list>[0], signal: AbortSignal) => list({ ...q, timeZone }, signal),
    [timeZone]
  )
  const title = text('usage')
  usePageTitle(title)
  const columns = useColumns()
  const {
    list: props,
    query,
    change,
    filters
  } = useAiList('/ocrai/ai-usage', loadCalls, () => formatInstant(Date.now(), timeZone).slice(0, 7))
  const load = useCallback(
    (signal: AbortSignal) => summary({ ...query, timeZone }, signal),
    [query, timeZone]
  )
  const stats = useLookup(load)
  const totals = stats.data?.length
    ? stats.data
    : [{ currency: '', amount: null, calls: 0, successes: 0, unpriced: 0, tokens: null }]
  return (
    <section className={styles.page} aria-label={title}>
      <DataList
        {...props}
        columns={columns}
        stickyHeader
        filters={
          <div>
            <SearchBar {...filters} wrap placeholder={text('findUsage')}>
              <DatePicker
                picker="month"
                allowClear={false}
                aria-label={text('month')}
                value={dayjs(query.month)}
                onChange={(d) => d && change({ month: d.format('YYYY-MM') })}
              />
              <InputNumber
                aria-label={text('appId')}
                placeholder={text('appId')}
                min={1}
                precision={0}
                value={query.appId ?? null}
                onChange={(v) => change({ appId: v ?? undefined })}
              />
            </SearchBar>
            {stats.error ? (
              <Button onClick={stats.retry}>{ui('Message.LoadRetry')}</Button>
            ) : (
              totals.map((s) => (
                <div className={styles.stats} key={s.currency}>
                  {[
                    [text('totalAmount'), amount(s.amount) + ' ' + s.currency],
                    [text('calls'), s.calls],
                    [text('ok'), s.successes],
                    [text('totalTokens'), s.tokens ?? '—'],
                    [text('unpriced'), s.unpriced]
                  ].map(([key, value]) => (
                    <div key={key}>
                      <span>{key}</span>
                      <strong>
                        <bdi>{stats.data ? value : '—'}</bdi>
                      </strong>
                    </div>
                  ))}
                </div>
              ))
            )}
          </div>
        }

        cardClassName={styles.card}
        cardLabel={(item) => String(item.modelName)}
        cardContent={(item, actions) => (
          <MobileCards row={item} actions={actions} columns={columns} />
        )}
      />
    </section>
  )
}
