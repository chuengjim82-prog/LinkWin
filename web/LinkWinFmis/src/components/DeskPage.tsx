import { useEffect, useId, useState, type ReactNode } from 'react'
import { Alert, Button, Form, Input, InputNumber, Select, Space, message } from 'antd'
import { useFunctionAccess } from '@shared/useFunctionAccess'
import EditorDrawer from '@shared/components/EditorDrawer'
import drawer from '@shared/components/EditorDrawer.module.css'
import { useEditGuard } from '@shared/hooks/useEditGuard'
import DataList from '@shared/components/DataList'
import SearchBar from '@shared/components/SearchBar'
import { currentZone } from '@shared/timeZone'
import { usePagedList } from './usePagedList'
import { useFinanceText } from '@/i18n/finance'
import { deskPath, choices, execute } from '@/api/Fins/Desk'
import {
  pages,
  fields,
  readBankCsv,
  type DeskRow,
  type Choice,
  type Command,
  type BankRow
} from '@/types/Fins/Desk'
import styles from './FinanceData.module.css'

type Props = {
  kind: string
  resource: string
  columns: string[]
  mobile: (key: string, title: string, value: ReactNode) => ReactNode
}
const references: Record<string, string[]> = {
  PayRequest: ['payLine'],
  Approve: ['payNo', 'accountNum'],
  Release: ['payNo', 'reserveNo'],
  Pay: ['payNo', 'reserveNo'],
  Return: ['payNo'],
  Advance: ['payNo', 'employee'],
  Claim: ['recNo'],
  CustomerRefund: ['recNo'],
  SupplierRefund: ['paidNo'],
  ReceiveApply: ['sourceLine', 'recNo'],
  PayApply: ['payLine', 'paidNo'],
  Offset: ['sourceLine', 'payLine'],
  Undo: ['allocationId'],
  ReplyAR: ['statementLine'],
  ReplyAP: ['statementLine'],
  VerifyBank: ['bankId'],
  Unmatch: ['matchId']
}
const optionKinds: Record<string, string> = {
  companyId: 'company',
  accountId: 'account',
  partyId: 'party',
  currency: 'currency'
}
function localDay() {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: currentZone(),
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date())
}
export default function DeskPage({ kind, resource, columns, mobile }: Props) {
  const t = useFinanceText()
  const path = deskPath(resource)
  const list = usePagedList<DeskRow>(path, 'today=' + localDay())
  const can = useFunctionAccess()
  const [action, setAction] = useState('')
  const [request, setRequest] = useState('')
  const formId = useId()
  const guard = useEditGuard(() => setRequest(''), request)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState('')
  const [form] = Form.useForm<Command>()
  const company = Form.useWatch('companyId', form)
  const [options, setOptions] = useState<Choice[]>([])
  const [bank, setBank] = useState<BankRow[]>([])
  useEffect(() => {
    if (!request) return
    const controller = new AbortController()
    void choices(path, controller.signal)
      .then((x) => {
        if (!controller.signal.aborted) setOptions(x)
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailure('error')
      })
    return () => controller.abort()
  }, [path, request])
  function open(op: string) {
    setBank([])
    setOptions([])
    setFailure('')
    setAction(op)
    setRequest(crypto.randomUUID())
  }
  async function submit(data: Command) {
    if (!request || busy) return
    if (action === 'Import' && !bank.length) {
      setFailure('invalidFile')
      return
    }
    setBusy(true)
    try {
      const result = await execute(path, action, request, {
        ...data,
        bankRows: action === 'Import' ? bank : undefined
      })
      message.success(t('done') + ' #' + result)
      setRequest('')
      list.refresh()
    } catch (e) {
      message.error(e instanceof Error ? e.message : t('error'))
    } finally {
      setBusy(false)
    }
  }
  function label(k: string) {
    if (k === 'pending') return t('pendingCount')
    if (['company', 'review', 'margin', 'Advance'].includes(k)) return t('Field' + k)
    if (action && (k === 'sourceId' || k === 'targetId'))
      return t(references[action]?.[k === 'sourceId' ? 0 : 1] ?? k)
    if (k === 'received') return t('receivedValue')
    if (k === 'amount' && action.startsWith('Reply')) return t('replyAmount')
    return t(k)
  }
  const cols = columns.map((key) => ({
    key,
    title: label(key),
    width: key === 'evidence' || key === 'party' ? 205 : 145,
    render: (r: DeskRow) => {
      const value = r[key]
      if (value == null) return '—'
      if (['kind', 'status', 'review'].includes(key)) return label(String(value))
      return <bdi>{value}</bdi>
    }
  }))
  function editor(k: string) {
    const type =
      k === 'targetId' && action === 'Approve'
        ? 'beneficiary'
        : k === 'targetId' && action === 'Advance'
          ? 'party'
          : optionKinds[k]
    if (type)
      return (
        <Select
          allowClear
          showSearch={{ optionFilterProp: 'label' }}
          onChange={() => {
            if (k === 'companyId') form.resetFields(['accountId', 'partyId', 'targetId'])
          }}
          options={options
            .filter(
              (o) =>
                o.kind === type && (type === 'company' || !o.companyId || company === o.companyId)
            )
            .map((o) => ({ label: o.label, value: type === 'currency' ? o.label : o.id }))}
        />
      )
    if (k === 'evidence') return <Input maxLength={250} />
    if (k === 'businessDate') return <Input type="date" />
    if (k === 'amount' || k === 'received') return <InputNumber stringMode precision={2} min="0" />
    return <InputNumber min={1} precision={0} />
  }
  return (
    <section className={styles.page}>
      <DataList<DeskRow>
        resourceKey={path}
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
            wrap
            label={t(kind)}
            defaultKeyword={list.keyword}
            onSearch={list.search}
            actions={
              <Space wrap>
                {pages[kind]
                  .filter((op) => can(op.toLowerCase()))
                  .map((op, i) => (
                    <Button
                      key={op}
                      type={i === 0 ? 'primary' : 'default'}
                      onClick={() => open(op)}
                    >
                      {label(op)}
                    </Button>
                  ))}
              </Space>
            }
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
          title={label(action)}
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
          {failure && <Alert type="error" title={t(failure)} />}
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
            initialValues={{ businessDate: localDay() }}
            onFinish={(values: Command) => void submit(values)}
          >
            {['companyId', ...(fields[action] ?? []), 'businessDate', 'evidence'].map((k) => {
              if (k === 'lines')
                return (
                  <Form.List name="lines" key={k} initialValue={[{}]}>
                    {(rows, { add, remove }) => (
                      <>
                        {rows.map(({ key, name }) => (
                          <div key={key} className={drawer.fields}>
                            <Form.Item
                              name={[name, 'id']}
                              label={t(action === 'Match' ? 'bankId' : 'billItemId')}
                              rules={[{ required: true }]}
                            >
                              <InputNumber min={1} precision={0} />
                            </Form.Item>
                            {action === 'Match' && (
                              <Form.Item
                                name={[name, 'targetId']}
                                label={t('journalId')}
                                rules={[{ required: true }]}
                              >
                                <InputNumber min={1} precision={0} />
                              </Form.Item>
                            )}
                            <Form.Item
                              name={[name, 'amount']}
                              label={t('amount')}
                              rules={[{ required: true }]}
                            >
                              <InputNumber stringMode precision={2} />
                            </Form.Item>
                            <Button disabled={rows.length === 1} onClick={() => remove(name)}>
                              {t('remove')}
                            </Button>
                          </div>
                        ))}
                        <Button onClick={() => add()}>{t('addLine')}</Button>
                      </>
                    )}
                  </Form.List>
                )
              if (k === 'bankRows')
                return (
                  <Form.Item
                    key={k}
                    label={t(k)}
                    extra="CSV · externalId,businessDate,postingDate,amount,balance,evidence"
                  >
                    <Input
                      type="file"
                      accept=".csv"
                      onChange={(e) => {
                        guard.mark()
                        const file = e.target.files?.[0]
                        setBank([])
                        setFailure('')
                        if (!file) return
                        if (file.size > 2000000) {
                          setFailure('invalidFile')
                          return
                        }
                        void file
                          .text()
                          .then((text) => {
                            setBank(readBankCsv(text))
                            form.setFieldValue('evidence', file.name)
                          })
                          .catch(() => setFailure('invalidFile'))
                      }}
                    />
                    {bank.length > 0 && (
                      <div>
                        {bank.length} · {bank[0].postingDate} — {bank[bank.length - 1].postingDate}
                      </div>
                    )}
                  </Form.Item>
                )
              return (
                <Form.Item
                  key={k}
                  name={k}
                  label={label(k)}
                  rules={[
                    { required: !(k === 'partyId' && action === 'Receive'), message: label(k) }
                  ]}
                >
                  {editor(k)}
                </Form.Item>
              )
            })}
          </Form>
        </EditorDrawer>
      )}
    </section>
  )
}
