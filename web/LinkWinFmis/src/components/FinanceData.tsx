import PageTabs from '@shared/components/PageTabs'
import { useEffect, useId, useRef, useState } from 'react'
import { Button, Form, Input, InputNumber, Select, Switch, message } from 'antd'
import { SyncOutlined } from '@ant-design/icons'
import useMediaQuery from './useMediaQuery'
import EditorDrawer from '@shared/components/EditorDrawer'
import drawer from '@shared/components/EditorDrawer.module.css'
import ContinueAdding from '@shared/components/ContinueAdding'
import { useEditGuard } from '@shared/hooks/useEditGuard'
import MultiLangInput from '@shared/components/MultiLangInput'
import MultiLangText from '@shared/components/MultiLangText'
import DataList from '@shared/components/DataList'
import SearchBar from '@shared/components/SearchBar'
import { useFunctionAccess } from '@shared/useFunctionAccess'
import { useListState } from '@shared/hooks/ListHistory'
import { usePagedList } from './usePagedList'
import { catalog, type Row, type Kind } from '@/types/Base/FinanceData'
import { getChoices, saveData, syncParties } from '@/api/Base/FinanceData'
import { useFinanceText } from '@/i18n/finance'
import styles from './FinanceData.module.css'

const tabs: Kind[] = ['PartyInfo', 'PartySetting', 'PartyAccount', 'PartyRelation']
const flags = ['isActived', 'needStatement', 'allowPrepay', 'isDefault']
const enums: Record<string, string[]> = {
  partyType: ['customerPartyId', 'supplierPartyId', 'employee'],
  direction: ['income', 'expense'],
  terms: ['cash', 'monthly', 'ticket', 'advance']
}
const refs: Record<string, number[]> = {
  companyId: [10],
  partyId: [1, 2, 3],
  customerPartyId: [1],
  supplierPartyId: [2],
  currency: [11],
  baseCurrency: [11],
  targetCurrency: [11]
}
type Layout = {
  kind: Kind
  width: (key: string) => number | undefined
  mobile: (key: string, title: string, value: React.ReactNode) => React.ReactNode
}
export default function FinanceData({ kind, ...layout }: Layout) {
  const [tab, setTab] = useListState<Kind>('finance:party-tab', 'PartyInfo')
  const t = useFinanceText()
  const active = kind === 'PartyInfo' ? tab : kind
  const can = useFunctionAccess()
  const compact = useMediaQuery('(max-width: 767px)')
  const [syncing, setSyncing] = useState(false)
  const [revision, setRevision] = useState(0)
  async function sync() {
    if (syncing) return
    setSyncing(true)
    try {
      await syncParties(catalog.PartyInfo.path)
      setRevision((n) => n + 1)
      message.success(t('done'))
    } catch (e) {
      message.error(e instanceof Error ? e.message : t('error'))
    } finally {
      setSyncing(false)
    }
  }
  return (
    <section className={styles.page}>
      {kind === 'PartyInfo' && (
        <PageTabs
          activeKey={tab}
          tabBarExtraContent={
            can('edit') && (
              <Button
                icon={<SyncOutlined />}
                aria-label={t('sync')}
                title={t('sync')}
                loading={syncing}
                onClick={() => void sync()}
              >
                {compact ? null : t('sync')}
              </Button>
            )
          }
          items={tabs.map((key) => ({ key, label: t(key === 'PartyInfo' ? 'info' : key) }))}
          onChange={(key) => setTab(tabs.find((item) => item === key) ?? 'PartyInfo')}
        />
      )}
      <Records {...layout} key={active} kind={active} revision={revision} />
    </section>
  )
}
function Records({ kind, width, mobile, revision }: Layout & { revision: number }) {
  const { fields, path, locked } = catalog[kind]
  const t = useFinanceText()
  const list = usePagedList<Row>(path)
  const [choices, setChoices] = useState<Row[]>([])
  const [attempt, retry] = useState(0)
  const [failed, fail] = useState(false)
  const [editing, edit] = useState<Row | null>()
  const formId = useId()
  const [again, setAgain] = useState(false)
  const guard = useEditGuard(() => edit(undefined), editing)
  const [busy, setBusy] = useState(false)
  const [form] = Form.useForm()
  const readOnly = kind === 'PartyInfo'
  const previousRevision = useRef(revision)
  const { refresh } = list
  useEffect(() => {
    if (previousRevision.current === revision) return
    previousRevision.current = revision
    fail(false)
    refresh()
  }, [revision, refresh])
  useEffect(() => {
    const controller = new AbortController()
    void getChoices(path, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setChoices(data)
      })
      .catch(() => {
        if (!controller.signal.aborted) fail(true)
      })
    return () => controller.abort()
  }, [path, attempt, revision])
  function options(k: string): { label: string; value: string | number }[] {
    if (enums[k]) return enums[k].map((key, i) => ({ label: t(key), value: i + 1 }))
    return choices
      .filter((x) => refs[k]?.includes(x.partyType))
      .map((x) => ({
        value: x.partyType === 11 ? x.code : x.id,
        label: [x.partyType < 10 ? t(enums.partyType[x.partyType - 1]) : '', x.code, x.name]
          .filter(Boolean)
          .join(' · ')
      }))
  }
  const columns = fields.map((k) => ({
    key: k,
    title: t(k === 'names' ? 'name' : k),
    width: width(k) ?? (refs[k] || k.startsWith('name') ? 225 : 150),
    render: (r: Row) => {
      if (k === 'names') return <MultiLangText value={r.names} empty={r.displayName || r.code} />
      const v = r[k]
      if (typeof v === 'object') return '—'
      if (flags.includes(k)) return t(v ? 'yes' : 'no')
      if (enums[k] || refs[k])
        return options(k).find((x) => x.value === v)?.label ?? String(v ?? '')
      return <bdi>{String(v ?? '').split(k.endsWith('Date') ? 'T' : '\u0000')[0]}</bdi>
    }
  }))
  async function submit(data: Partial<Row>) {
    if (busy) return
    setBusy(true)
    try {
      await saveData(path, editing ?? null, data)
      message.success(t('done'))
      guard.clear()
      if (editing === null && again) form.resetFields()
      else edit(undefined)
      list.refresh()
    } catch (e) {
      message.error(e instanceof Error ? e.message : t('error'))
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <DataList<Row>
        resourceKey={path}
        columns={columns}
        stickyHeader
        dataSource={list.rows}
        cardContent={(row, actions) => (
          <div>
            {columns.map((c) => mobile(c.key, c.title, c.render(row)))}
            {actions}
          </div>
        )}
        loading={list.loading || busy}
        error={failed ? t('error') : list.error}
        retry={() => {
          fail(false)
          retry((x) => x + 1)
          list.refresh()
        }}
        filters={
          <SearchBar
            compact
            label={t(kind)}
            defaultKeyword={list.keyword}
            onSearch={list.search}
            {...(!readOnly
              ? {
                  onCreate: () => {
                    setAgain(false)
                    edit(null)
                  }
                }
              : {})}
          />
        }
        {...(!readOnly ? { onEdit: (r: Row) => edit(r) } : {})}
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
      {editing !== undefined && (
        <EditorDrawer
          mobileDrawer
          title={t(kind)}
          saving={busy}
          onCancel={guard.cancel}
          formId={formId}
          footerStart={
            editing === null && (
              <ContinueAdding checked={again} onChange={setAgain} disabled={busy} />
            )
          }
        >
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
            preserve={false}
            layout="vertical"
            onFinish={(data: Partial<Row>) => void submit(data)}
            initialValues={Object.fromEntries(
              fields.map((k) => [
                k,
                editing
                  ? k.endsWith('Date')
                    ? typeof editing[k] === 'string'
                      ? editing[k].slice(0, 10)
                      : undefined
                    : editing[k]
                  : flags.includes(k)
                    ? k === 'isActived'
                    : k === 'creditDays'
                      ? 0
                      : undefined
              ])
            )}
          >
            {fields.map((k) => {
              if (k === 'names') return <MultiLangInput key={k} name="names" label={t('name')} />
              const disabled = !!editing && locked.includes(k)
              return (
                <Form.Item
                  key={k}
                  name={k}
                  label={t(k)}
                  className={flags.includes(k) ? drawer.toggle : undefined}
                  valuePropName={flags.includes(k) ? 'checked' : 'value'}
                  rules={[{ required: true, message: t(k) }]}
                >
                  {flags.includes(k) ? (
                    <Switch />
                  ) : enums[k] || refs[k] ? (
                    <Select
                      disabled={disabled}
                      showSearch={{ optionFilterProp: 'label' }}
                      options={options(k)}
                    />
                  ) : k === 'rate' ? (
                    <InputNumber stringMode min="0.0000000001" precision={10} />
                  ) : k === 'creditDays' ? (
                    <InputNumber min={0} max={3650} precision={0} />
                  ) : (
                    <Input
                      disabled={disabled}
                      type={k.endsWith('Date') ? 'date' : 'text'}
                      maxLength={['code', 'accountNum'].includes(k) ? 100 : 250}
                    />
                  )}
                </Form.Item>
              )
            })}
          </Form>
        </EditorDrawer>
      )}
    </>
  )
}
