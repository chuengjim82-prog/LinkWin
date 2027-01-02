import { useEffect, useId, useState, type ReactNode } from 'react'
import { Form, Input, Select, InputNumber, Button, Alert, message } from 'antd'
import EditorDrawer from '@shared/components/EditorDrawer'
import drawer from '@shared/components/EditorDrawer.module.css'
import { useEditGuard } from '@shared/hooks/useEditGuard'
import DataList from '@shared/components/DataList'
import SearchBar from '@shared/components/SearchBar'
import { usePagedList } from './usePagedList'
import { choices, post, fundPath } from '@/api/Fund/Operations'
import { fields, type Entry, type Input as FundInput } from '@/types/Fund/Operations'
import { useFinanceText } from '@/i18n/finance'
import styles from './FinanceData.module.css'

type Props = {
  kind: string
  path: string
  columns: string[]
  mobile: (key: string, title: string, value: ReactNode) => ReactNode
}
export default function Operations({ kind, path: resource, columns, mobile }: Props) {
  const path = fundPath(resource)
  const list = usePagedList<Entry>(path)
  const t = useFinanceText()
  const [options, setOptions] = useState<Entry[]>([])
  const [request, setRequest] = useState('')
  const formId = useId()
  const guard = useEditGuard(() => setRequest(''), request)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const [form] = Form.useForm<FundInput>()
  const account = Form.useWatch('accountId', form)
  const from = options.find((x) => x.kind === 'account' && x.id === account)
  useEffect(() => {
    if (!request) return
    const controller = new AbortController()
    void choices(path, controller.signal)
      .then((items) => {
        if (!controller.signal.aborted) setOptions(items)
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true)
      })
    return () => controller.abort()
  }, [path, request])
  async function submit(data: FundInput) {
    if (busy || !request) return
    setBusy(true)
    try {
      await post(path, request, data)
      setRequest('')
      message.success(t('done'))
      list.refresh()
    } catch (e) {
      message.error(e instanceof Error ? e.message : t('error'))
    } finally {
      setBusy(false)
    }
  }
  function label(k: string) {
    return t(kind === 'Inventory' && k === 'amount' ? 'count' : k)
  }
  const cols = columns.map((key) => ({
    key,
    title: label(key),
    width: key === 'evidence' ? 245 : 170,
    render: (r: Entry) => <bdi>{key === 'kind' ? t(r.kind) : r[key]}</bdi>
  }))
  return (
    <section className={styles.page}>
      <DataList<Entry>
        resourceKey={path}
        columns={cols}
        dataSource={list.rows}
        stickyHeader
        cardContent={(row) => <div>{cols.map((c) => mobile(c.key, c.title, c.render(row)))}</div>}
        loading={list.loading}
        error={list.error}
        retry={list.refresh}
        filters={
          <SearchBar
            compact
            label={t(kind)}
            defaultKeyword={list.keyword}
            onSearch={list.search}
            {...(fields[kind].length
              ? {
                  onCreate: () => {
                    setFailed(false)
                    setOptions([])
                    setRequest(crypto.randomUUID())
                  }
                }
              : {})}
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
      {request && (
        <EditorDrawer
          mobileDrawer
          title={t(kind)}
          saving={busy}
          onCancel={guard.cancel}
          submit={
            <Button
              type="primary"
              htmlType="submit"
              form={formId}
              loading={busy}
              aria-keyshortcuts="Control+S Meta+S"
            >
              {t('confirm')}
            </Button>
          }
        >
          {failed ? (
            <Alert type="error" title={t('error')} />
          ) : (
            kind !== 'Inventory' && <Alert type="warning" title={t('note')} />
          )}
          <Form
            id={formId}
            className={drawer.fields}
            disabled={busy}
            colon={false}
            clearOnDestroy
            form={form}
            onValuesChange={guard.mark}
            scrollToFirstError={{ focus: true, block: 'center' }}
            onKeyDown={(e) => {
              if (
                (e.ctrlKey || e.metaKey) &&
                e.key.toLowerCase() === 's' &&
                !e.nativeEvent.isComposing
              ) {
                e.preventDefault()
                if (!busy) form.submit()
              }
            }}
            layout="vertical"
            preserve={false}
            onFinish={(data: FundInput) => void submit(data)}
          >
            {fields[kind].map((k) => (
              <Form.Item
                key={k}
                name={k}
                label={label(k)}
                rules={[{ required: true, message: label(k) }]}
              >
                {k.endsWith('Id') ? (
                  <Select
                    showSearch={{ optionFilterProp: 'label' }}
                    onChange={() => {
                      if (k === 'accountId') form.resetFields(['targetId'])
                    }}
                    options={options
                      .filter((x) =>
                        k === 'itemId'
                          ? x.kind !== 'account'
                          : x.kind === 'account' &&
                            (k !== 'targetId' ||
                              (from &&
                                x.id !== from.id &&
                                (kind === 'Transfer'
                                  ? x.currency === from.currency
                                  : x.currency !== from.currency)))
                      )
                      .map((x) => ({
                        value: x.id,
                        label: [x.kind !== 'account' ? t(x.kind) : '', x.account, x.currency]
                          .filter(Boolean)
                          .join(' · ')
                      }))}
                  />
                ) : k === 'businessDate' ? (
                  <Input type="date" />
                ) : k === 'evidence' ? (
                  <Input maxLength={250} />
                ) : (
                  <InputNumber stringMode min={kind === 'Inventory' ? '0' : '0.01'} precision={2} />
                )}
              </Form.Item>
            ))}
          </Form>
        </EditorDrawer>
      )}
    </section>
  )
}
