import { useEffect, useState } from 'react'
import { Alert, Button, Empty, Flex, Pagination, Select, Spin, Tag, Typography } from 'antd'
import { DownloadOutlined, FileSearchOutlined, ReloadOutlined } from '@ant-design/icons'
import PageDrawer from '@shared/components/PageDrawer'
import { langItemApi } from '@/api/Basc/LangItem'
import type { LanguageIssue } from '@/types/Basc/LangItem'
import type { LanguageCatalog } from '@/types/Basc/LanguageAdmin'
import useLanguageAdmin from '@/components/Language/useLanguageAdmin'
import BatchTranslations from './BatchTranslations'
import styles from './index.module.css'

const kinds = [
  'Invalid',
  'Mismatch',
  'Module',
  'Duplicate',
  'Missing',
  'Repeated',
  'Orphan'
] as const
const pageSize = 20

function download(rows: (string | number | null)[][]) {
  const csv = rows
    .map((row) =>
      row
        .map((value) => {
          const raw = String(value ?? '')
          const safe = /^\s*[=+@-]/.test(raw) ? "'" + raw : raw
          return '"' + safe.replaceAll('"', '""') + '"'
        })
        .join(',')
    )
    .join('\r\n')
  const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'language-check.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

type Props = { catalog: LanguageCatalog; saved: () => void }
export default function HealthDrawer({ catalog, saved }: Props) {
  const { text, rtl } = useLanguageAdmin()
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button
        icon={<FileSearchOutlined aria-hidden />}
        aria-label={text('LangItem.Health')}
        title={text('LangItem.Health')}
        onClick={() => setOpen(true)}
      >
        {text('LangItem.Health')}
      </Button>
      <PageDrawer
        title={text('LangItem.Health')}
        size="min(960px, 100vw)"
        placement={rtl ? 'left' : 'right'}
        open={open}
        onClose={() => setOpen(false)}
      >
        {open && <Results catalog={catalog} saved={saved} />}
      </PageDrawer>
    </>
  )
}

function Results({ catalog, saved }: Props) {
  const { text, ui, applicationName, languageName } = useLanguageAdmin()
  const [rows, setRows] = useState<LanguageIssue[]>()
  const [failed, setFailed] = useState(false)
  const [run, setRun] = useState(0)
  const [page, setPage] = useState(1)
  const [filters, setFilters] = useState<
    Partial<Record<'kind' | 'appsId' | 'areaCode' | 'langCode', string>>
  >({})
  useEffect(() => {
    const controller = new AbortController()
    langItemApi
      .check(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setRows(data)
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true)
      })
    return () => controller.abort()
  }, [run])
  const appName = (id: number | null) => {
    if (id == null) return '—'
    return applicationName(catalog.apps.find((a) => a.id === id) ?? { id, name: String(id) })
  }
  const kindName = (k: LanguageIssue['kind']) =>
    text(k === 'Module' ? 'LangItem.ModuleIssue' : `LangItem.${k}`)
  const keys: (keyof typeof filters)[] = ['kind', 'appsId', 'areaCode', 'langCode']
  const matches = (rows ?? []).filter((r) =>
    keys.every((key) => !filters[key] || String(r[key]) === filters[key])
  )
  const fields = [
    text('LangItem.Kind'),
    text('LangArea.App'),
    text('LangItem.Module'),
    'ID',
    text('LangItem.Code'),
    text('LangItem.Original'),
    text('LangItem.Target'),
    text('LangItem.Actual'),
    text('LangItem.Source'),
    text('LangItem.RecordId')
  ]
  const values = (r: LanguageIssue) => [
    kindName(r.kind),
    appName(r.appsId),
    r.areaCode,
    r.itemId,
    r.textCode,
    r.original,
    r.langCode,
    r.actual,
    r.sourceTable,
    r.sourceId
  ]
  function filter(
    key: keyof typeof filters,
    label: string,
    options: { label: string; value: string }[]
  ) {
    return (
      <Select
        className={styles.healthFilter ?? ''}
        allowClear
        showSearch={{ optionFilterProp: 'label' }}
        aria-label={label}
        placeholder={label}
        value={filters[key]}
        options={options}
        onChange={(value: string | undefined) => {
          setFilters({ ...filters, [key]: value })
          setPage(1)
        }}
      />
    )
  }
  const loading = !rows && !failed
  return (
    <Flex vertical gap="middle">
      <Typography.Text type="secondary">{text('LangItem.HealthHint')}</Typography.Text>
      <Flex wrap gap="small">
        <Button
          loading={loading}
          icon={<ReloadOutlined />}
          onClick={() => {
            setFailed(false)
            setRows(undefined)
            setFilters({})
            setPage(1)
            setRun(run + 1)
          }}
        >
          {text('LangItem.CheckAgain')}
        </Button>
        <BatchTranslations
          catalog={catalog}
          rows={matches}
          saved={() => {
            setRows(undefined)
            setPage(1)
            setRun(run + 1)
            saved()
          }}
        />
        <Button
          type="primary"
          disabled={!matches.length}
          icon={<DownloadOutlined />}
          onClick={() => download([fields, ...matches.map(values)])}
        >
          {text('LangItem.ExportResults')}
        </Button>
      </Flex>
      {failed && <Alert type="error" showIcon title={text('LangItem.CheckFailed')} />}
      {loading && <Spin />}
      {rows &&
        (rows.length === 0 ? (
          <Alert type="success" showIcon title={text('LangItem.Healthy')} />
        ) : (
          <>
            <Flex wrap gap="small">
              {filter(
                'kind',
                text('LangItem.Kind'),
                kinds.map((k) => ({
                  value: k,
                  label: kindName(k) + ' (' + rows.filter((r) => r.kind === k).length + ')'
                }))
              )}
              {filter(
                'appsId',
                ui('Form.AllApps'),
                [...new Set(rows.map((r) => r.appsId))].map((id) => ({
                  value: String(id),
                  label: appName(id)
                }))
              )}
              {filter(
                'areaCode',
                text('LangItem.Module'),
                [...new Set(rows.map((r) => r.areaCode))].map((code) => ({
                  value: String(code),
                  label: code ?? '—'
                }))
              )}
              {filter(
                'langCode',
                text('LangItem.Target'),
                catalog.languages
                  .filter((l) => rows.some((r) => r.langCode === l.langCode))
                  .map((l) => ({ value: l.langCode, label: languageName(l) }))
              )}
            </Flex>
            <Typography.Text>
              {text('LangItem.HealthCount', { total: rows.length, count: matches.length })}
            </Typography.Text>
            {!matches.length && <Empty description={text('LangItem.NoMatches')} />}
            {matches.slice((page - 1) * pageSize, page * pageSize).map((r) => (
              <article
                className={styles.issue}
                key={JSON.stringify([r.kind, r.itemId, r.langCode, r.sourceTable, r.sourceId])}
              >
                <Flex wrap gap="small" align="center">
                  <Tag color={['Repeated', 'Orphan', 'Missing'].includes(r.kind) ? 'gold' : 'red'}>
                    {kindName(r.kind)}
                  </Tag>
                  {r.langCode && <Tag>{r.langCode}</Tag>}
                  <strong dir="auto">{r.textCode}</strong>
                  <Typography.Text type="secondary">
                    {appName(r.appsId)} · {r.areaCode} · ID {r.itemId ?? '—'}
                  </Typography.Text>
                </Flex>
                {r.original != null && (
                  <div>
                    {text('LangItem.Original')} · <bdi>{r.original}</bdi>
                  </div>
                )}
                {(r.actual != null || r.kind === 'Mismatch') && (
                  <div>
                    {text('LangItem.Actual')} · <bdi>{r.actual ?? '—'}</bdi>
                  </div>
                )}
                {r.sourceTable && (
                  <Typography.Text type="secondary">
                    <bdi>
                      {r.sourceTable} #{r.sourceId}
                    </bdi>
                  </Typography.Text>
                )}
              </article>
            ))}
            <Pagination
              simple
              hideOnSinglePage
              current={page}
              onChange={setPage}
              total={matches.length}
              pageSize={pageSize}
              showSizeChanger={false}
            />
          </>
        ))}
    </Flex>
  )
}
