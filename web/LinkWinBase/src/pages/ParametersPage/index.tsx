import useLanguage from '@shared/i18n/useLanguage'
import { readPageSize, writePageSize } from '@shared/hooks/useListPreferences'
import SearchBar from '@shared/components/SearchBar'
import useMediaQuery from '@shared/components/useMediaQuery'
import { useEffect, useState, useRef } from 'react'
import { PlusOutlined } from '@ant-design/icons'
import { Button, Empty, Form, Input, InputNumber, Select, Switch, message } from 'antd'
import EditorDrawer from '@shared/components/EditorDrawer'
import drawerStyles from '@shared/components/EditorDrawer.module.css'
import DataList, { ListActions } from '@shared/components/DataList'
import ContinueAdding from '@shared/components/ContinueAdding'
import { usePageTitle } from '@/branding'
import { languageApi } from '@/api/language'
import {
  parameters,
  type ParameterQuery,
  type ParameterRow,
  type ParameterForm
} from '@/api/parameters'
import { useDesktopColumns } from './DesktopTable'
import MobileCards from './MobileCards'
import searchStyles from '../SingleLineSearch.module.css'
import styles from './index.module.css'

const initial: ParameterQuery = { page: 1, size: 20, keyword: '' }

export default function ParametersPage() {
  const {
    ui,
    langCode,
    reference: { text }
  } = useLanguage()
  const required = (name: string) => [
    { required: true, whitespace: true, message: ui('Form.Enter', { name }) }
  ]
  const mobile = useMediaQuery('(max-width: 767px)')
  const narrow = useMediaQuery('(max-width: 420px)')
  usePageTitle(text('Parameter.Title'))
  const [query, search] = useState<ParameterQuery>(() => ({
    ...initial,
    size: readPageSize('/basc/parameters')
  }))
  const [keyword, setKeyword] = useState('')
  const [catalog, setCatalog] = useState<{ id: number; name: string }[]>([])
  const apps = catalog.map((a) => ({
    value: a.id,
    label: a.id ? a.name : text('Parameter.Shared')
  }))
  const [result, setResult] = useState<{
    query: ParameterQuery
    items: ParameterRow[]
    total: number
    failed: boolean
  }>()
  const [editor, open] = useState<ParameterRow | null>()
  const [version, reset] = useState(0)
  const [keep, setKeep] = useState(false)
  const [saving, busy] = useState(false)
  const locked = useRef(false)
  const loading = result?.query !== query
  const builtin = !!editor?.isSysParam
  const appName = (id: number) => apps.find((a) => a.value === id)?.label ?? String(id)
  const columns = useDesktopColumns(appName)
  useEffect(() => {
    let active = true
    languageApi
      .catalog()
      .then((c) => {
        if (active) setCatalog(c.apps)
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [langCode])
  useEffect(() => {
    let active = true
    parameters
      .list(query)
      .then(({ items, total }) => {
        if (!active) return
        const last = Math.max(1, Math.ceil(total / query.size))
        if (query.page > last) search({ ...query, page: last })
        else setResult({ query, items, total, failed: false })
      })
      .catch(() => {
        if (active) setResult({ query, items: [], total: 0, failed: true })
      })
    return () => {
      active = false
    }
  }, [query])
  function create() {
    setKeep(false)
    open(null)
  }
  async function write(data: ParameterForm | number) {
    if (locked.current) return
    locked.current = true
    busy(true)
    try {
      if (typeof data === 'number') await parameters.remove(data)
      else {
        await parameters.save(editor?.id, data)
        if (!editor && keep) reset((v) => v + 1)
        else open(undefined)
      }
      message.success(typeof data === 'number' ? ui('Message.Deleted') : ui('Message.Saved'))
      search((q) => ({ ...q }))
    } catch {
      /* 请求层提示错误，保留表单 */
    } finally {
      locked.current = false
      busy(false)
    }
  }
  return (
    <section className={styles.page} aria-label={text('Parameter.Title')}>
      <DataList<ParameterRow>
        resourceKey="/basc/parameters"
        stickyHeader
        loading={loading}
        interactionBlocked={loading || saving}
        dataSource={result?.items ?? []}
        columns={columns}
        cardClassName={styles.card}
        cardContent={(row, actions) => (
          <MobileCards row={row} app={appName(row.appsId)} actions={actions} />
        )}
        error={result?.failed ? text('Parameter.LoadFailed') : ''}
        retry={() => search({ ...query })}
        empty={
          !query.keyword ? (
            <Empty description={text('Parameter.Empty')}>
              <Button disabled={!apps.length} type="primary" onClick={create}>
                {text('Parameter.First')}
              </Button>
            </Empty>
          ) : undefined
        }
        filters={
          <div className={searchStyles.filters}>
            <SearchBar
              compact={mobile}
              value={keyword}
              onChange={setKeyword}
              placeholder={narrow ? ui('Button.Search') : ui('Form.ParameterSearch')}
              loading={loading}
              onSearch={() => {
                search({ ...query, keyword: keyword.trim(), page: 1 })
              }}
              onReset={() => {
                search({ ...initial, size: query.size })
              }}
              actions={
                <Button
                  type="primary"
                  icon={<PlusOutlined aria-hidden />}
                  aria-label={ui('Button.Create')}
                  onClick={create}
                  disabled={!apps.length}
                >
                  {!narrow && ui('Button.Create')}
                </Button>
              }
            />
          </div>
        }
        actions={(row, mobile) => (
          <ListActions
            labels={mobile}
            label={text('Parameter.Item')}
            edit={() => open(row)}
            deleteHint={row.isSysParam ? text('Parameter.Protected') : undefined}
            confirm={{ disabled: row.isSysParam, onConfirm: () => void write(row.id) }}
          />
        )}
        page={{
          current: query.page,
          size: query.size,
          total: result?.total ?? 0,
          onChange: (page, size) => {
            if (size !== query.size) writePageSize('/basc/parameters', size)
            search({ ...query, page, size })
          }
        }}
      />
      {editor !== undefined && (
        <EditorDrawer
          mobileDrawer
          width={640}
          formId="parameter-editor"
          title={editor ? text('Parameter.Edit') : text('Parameter.Create')}
          onCancel={() => {
            if (!locked.current) open(undefined)
          }}
          saving={saving}
          footerStart={
            !editor && <ContinueAdding checked={keep} onChange={setKeep} disabled={saving} />
          }
        >
          <Form<ParameterForm>
            key={version}
            id="parameter-editor"
            layout="vertical"
            className={`${drawerStyles.fields} ${drawerStyles.twoColumn}`}
            disabled={saving}
            initialValues={editor ?? { appsId: 0, isSysParam: false, sortIndex: 0 }}
            onFinish={(data) => void write(data)}
          >
            <Form.Item
              label={text('Parameter.App')}
              name="appsId"
              rules={[
                { required: true, message: ui('Form.SelectNamed', { name: text('Parameter.App') }) }
              ]}
            >
              <Select disabled={builtin || saving} options={apps} />
            </Form.Item>
            <Form.Item
              label={text('Parameter.Code')}
              name="paramCode"
              rules={required(text('Parameter.Code'))}
            >
              <Input dir="ltr" disabled={builtin || saving} maxLength={100} />
            </Form.Item>
            <Form.Item
              label={text('Parameter.Name')}
              name="paramName"
              rules={required(text('Parameter.Name'))}
            >
              <Input maxLength={250} />
            </Form.Item>
            <Form.Item label={text('Parameter.Value')} name="paramValue">
              <Input maxLength={250} />
            </Form.Item>
            <Form.Item label={text('Parameter.Type')} name="paramType">
              <Input maxLength={50} />
            </Form.Item>
            <Form.Item
              label={text('Parameter.Sort')}
              name="sortIndex"
              rules={[
                { required: true, message: ui('Form.Enter', { name: text('Parameter.Sort') }) }
              ]}
            >
              <InputNumber precision={0} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item
              label={text('Parameter.BuiltIn')}
              name="isSysParam"
              valuePropName="checked"
              extra={text('Parameter.Hint')}
            >
              <Switch disabled={builtin || saving} />
            </Form.Item>
            <Form.Item label={text('Parameter.Remark')} name="remark">
              <Input.TextArea maxLength={255} />
            </Form.Item>
          </Form>
        </EditorDrawer>
      )}
    </section>
  )
}
