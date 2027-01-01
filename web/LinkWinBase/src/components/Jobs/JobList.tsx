import { useEffect, useState } from 'react'
import { Button, Form, InputNumber, Modal, Space, Switch, message } from 'antd'
import DataList, { type ListColumn } from '@shared/components/DataList'
import { useFunctionAccess } from '@shared/useFunctionAccess'
import { usePageTitle } from '@/branding'
import { list, change } from '@/api/Jobs/BgService'
import type { JobKind, JobRow } from '@/types/Jobs/BgService'
import { useJobsText } from './labels'
import type Mobile from './Mobile'

export default function JobList({
  kind,
  desktop,
  mobile: Card,
  styles
}: {
  kind: JobKind
  desktop: (text: (key: string) => string) => ListColumn<JobRow>[]
  mobile: typeof Mobile
  styles: Record<string, string>
}) {
  const text = useJobsText()
  usePageTitle(text(kind))
  const can = useFunctionAccess()
  const [query, setQuery] = useState({ keyword: '', page: 1, size: 20 })
  const [data, setData] = useState<{ items: JobRow[]; total: number }>({ items: [], total: 0 })
  const [failed, setFailed] = useState(false)
  const [loaded, setLoaded] = useState<typeof query>()
  const [saving, setSaving] = useState(false)
  const [edit, setEdit] = useState<JobRow>()
  const fields = desktop(text)
  function reload() {
    setQuery((q) => ({ ...q }))
  }
  useEffect(() => {
    const abort = new AbortController()
    void list(kind, query, abort.signal)
      .then((result) => {
        if (!abort.signal.aborted) {
          setData(result)
          setFailed(false)
        }
      })
      .catch(() => {
        if (!abort.signal.aborted) setFailed(true)
      })
      .finally(() => {
        if (!abort.signal.aborted) setLoaded(query)
      })
    return () => abort.abort()
  }, [kind, query])
  async function save(row: JobRow, run: boolean) {
    setSaving(true)
    try {
      await change(row, run)
      setEdit(undefined)
      message.success(text(run ? 'queued' : 'saved'))
      reload()
    } catch {
      /* Request displays the server message. */
    } finally {
      setSaving(false)
    }
  }
  return (
    <section className={styles.page} aria-label={text(kind)}>
      <DataList<JobRow>
        stickyHeader
        columns={fields}
        dataSource={data.items}
        loading={loaded !== query}
        error={failed ? text('error') : null}
        retry={reload}
        toolbar={<Button onClick={reload}>{text('reload')}</Button>}
        cardClassName={styles.card ?? ''}
        cardContent={(row, actions) => <Card fields={fields} row={row} actions={actions} />}
        onSearch={(keyword) => setQuery({ ...query, keyword, page: 1 })}
        page={{
          current: query.page,
          size: query.size,
          total: data.total,
          onChange: (page, size) => setQuery({ ...query, page, size })
        }}
        {...(kind === 'bg-service'
          ? {
              actionWidth: 230,
              actions: (row: JobRow) => (
                <Space wrap>
                  {can('edit') && (
                    <Button size="small" onClick={() => setEdit(row)}>
                      {text('edit')}
                    </Button>
                  )}
                  {can('run') && (
                    <Button
                      size="small"
                      disabled={saving || !row.active || row.running}
                      onClick={() => void save(row, true)}
                    >
                      {text('run')}
                    </Button>
                  )}
                </Space>
              )
            }
          : {})}
      />
      {edit && (
        <Modal
          open
          title={text('edit') + ' · ' + edit.code}
          onCancel={() => setEdit(undefined)}
          confirmLoading={saving}
          okButtonProps={{ htmlType: 'submit', form: 'job-settings' }}
        >
          <Form<JobRow>
            id="job-settings"
            layout="vertical"
            initialValues={edit}
            onFinish={(values) => void save({ ...edit, ...values }, false)}
          >
            <Form.Item name="active" label={text('active')} valuePropName="checked">
              <Switch />
            </Form.Item>
            {['seconds', 'batch', 'timeout'].map((key) => (
              <Form.Item key={key} name={key} label={text(key)} rules={[{ required: true }]}>
                <InputNumber
                  precision={0}
                  min={key === 'timeout' ? 5 : 1}
                  max={key === 'batch' ? 1000 : 86400}
                />
              </Form.Item>
            ))}
          </Form>
        </Modal>
      )}
    </section>
  )
}
