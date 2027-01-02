import PageTabs from '@shared/components/PageTabs'
import { useId, useState } from 'react'
import { Alert, Button, Form, Input, message } from 'antd'
import DataList from '@shared/components/DataList'
import SearchBar from '@shared/components/SearchBar'
import EditorDrawer from '@shared/components/EditorDrawer'
import drawer from '@shared/components/EditorDrawer.module.css'
import { useEditGuard } from '@shared/hooks/useEditGuard'
import { useListState } from '@shared/hooks/ListHistory'
import { useFunctionAccess } from '@shared/useFunctionAccess'
import { formatInstant } from '@shared/timeZone'
import { usePagedList } from '@/components/usePagedList'
import { useFinanceText } from '@/i18n/finance'
import { deskPath, followUp } from '@/api/Fins/Desk'
import type { DeskRow } from '@/types/Fins/Desk'
import { columns } from './DesktopTable'
import { mobile } from './MobileCards'
import styles from './index.module.css'

export default function FinanceDeskPage() {
  const [tab, setTab] = useListState('finance:issues', 'openIssues')
  const t = useFinanceText()
  return (
    <section className={styles.page}>
      <PageTabs
        activeKey={tab}
        onChange={setTab}
        items={['openIssues', 'issueHistory'].map((key) => ({ key, label: t(key) }))}
      />
      <Issues key={tab} history={tab === 'issueHistory'} />
    </section>
  )
}

function Issues({ history }: { history: boolean }) {
  const t = useFinanceText()
  const can = useFunctionAccess()
  const path = deskPath('/fins/desk')
  const key = path + (history ? ':history' : '')
  const list = usePagedList<DeskRow>(path, 'history=' + history, key)
  const formId = useId()
  const [editing, setEditing] = useState<{ row: DeskRow; request: string }>()
  const guard = useEditGuard(() => setEditing(undefined), editing)
  const [saving, setSaving] = useState(false)
  function open(row: DeskRow) {
    const request = Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) =>
      x.toString(16).padStart(2, '0')
    )
      .join('')
      .replace(/^(........)(....)(....)(....)(............)$/, '$1-$2-$3-$4-$5')
    setEditing({ row, request })
  }
  async function save({ note }: { note: string }) {
    if (!editing || saving) return
    setSaving(true)
    try {
      await followUp(editing.row.id, String(editing.row.status), note.trim(), editing.request)
      message.success(t('done'))
      setEditing(undefined)
      list.refresh()
    } catch (error) {
      message.error(error instanceof Error ? error.message : t('error'))
    } finally {
      setSaving(false)
    }
  }
  const cols = columns(history, can('followup')).map(([key, width]) => ({
    key,
    width,
    title: t(key === 'company' ? 'Fieldcompany' : key),
    render: (row: DeskRow) => {
      if (key === 'followUp')
        return (
          <Button type="link" onClick={() => open(row)}>
            {t('followUp')}
          </Button>
        )
      if (key === 'issueReason') return t('issue' + row.status)
      if (key === 'handledAt') return row.handledAt ? formatInstant(String(row.handledAt)) : '—'
      return <bdi>{row[key === 'lastNote' || key === 'issueNote' ? 'note' : key] ?? '—'}</bdi>
    }
  }))
  return (
    <>
      <DataList<DeskRow>
        resourceKey={key}
        columns={cols}
        stickyHeader
        dataSource={list.rows}
        cardContent={(row) => <div>{cols.map((c) => mobile(c.key, c.title, c.render(row)))}</div>}
        loading={list.loading}
        error={list.error}
        retry={list.refresh}
        filters={
          <SearchBar
            compact
            label={t('Desk')}
            defaultKeyword={list.keyword}
            onSearch={list.search}
          />
        }
        page={{
          current: list.page,
          size: list.pageSize,
          total: list.total,
          onChange: (p, s) => {
            list.setPageSize(s)
            list.setPage(p)
          }
        }}
      />
      {editing && (
        <EditorDrawer
          mobileDrawer
          title={t('followUp') + ' · ' + editing.row.orderNo}
          formId={formId}
          saving={saving}
          onCancel={guard.cancel}
        >
          <Alert
            type="info"
            title={t('issue' + editing.row.status)}
            description={t('followHint')}
          />
          <Form
            id={formId}
            layout="vertical"
            className={drawer.fields}
            disabled={saving}
            onValuesChange={guard.mark}
            scrollToFirstError={{ focus: true, block: 'center' }}
            onFinish={(values: { note: string }) => void save(values)}
            onKeyDown={(e) => {
              if (
                (e.ctrlKey || e.metaKey) &&
                e.key.toLowerCase() === 's' &&
                !e.nativeEvent.isComposing
              ) {
                e.preventDefault()
                if (!saving) e.currentTarget.requestSubmit()
              }
            }}
          >
            <Form.Item
              name="note"
              label={t('issueNote')}
              rules={[{ required: true, whitespace: true, message: t('issueNote') }]}
            >
              <Input.TextArea autoSize={{ minRows: 5, maxRows: 12 }} maxLength={500} showCount />
            </Form.Item>
          </Form>
        </EditorDrawer>
      )}
    </>
  )
}
