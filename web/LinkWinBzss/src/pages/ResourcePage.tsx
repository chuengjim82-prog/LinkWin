import SuppTypeSelect from './SuppTypeSelect'
import DataList, { type ListColumn } from '@shared/components/DataList'
import { servicePageAfterSave } from './serviceList'
import { usePagedList } from '@/components/usePagedList'
import { useRef, useState, type ReactNode } from 'react'
import { Button, Empty, Input, Tag, Tooltip, message } from 'antd'
import { FileTextOutlined, InboxOutlined, PlusOutlined } from '@ant-design/icons'
import { api } from '@/api'
import { useCountries } from '@/components/CountrySelect'
import type { ResourceDef } from '@/resources'
import { ResourceDialog } from './ResourceDialog'
import { Actions, CatalogEditor } from './CatalogControls'
import emptyView from './CgBjTemplatePage.module.css'
import guide from './ServicesPage.module.css'
import styles from './ResourcePage.module.css'

export type ResourceRow = { id: number } & Record<string, unknown>

const emptyHints: Partial<Record<string, string>> = {
  parameters: '添加参数名称、参数值和类型',
  'fee-items': '填写费用名称并选择费用单位',
  'fee-units': '添加费用单位的中文、英文和阿文名称'
}

export type CardHeader = {
  name: string | string[]
  subtitle?: string
  suffix?: string
  badge?: string
}

const cardHeaders: Partial<Record<string, CardHeader>> = {
  'fee-items': { name: 'nameCn', subtitle: 'nameEn', badge: 'isActived' },
  'fee-units': { name: ['nameCn', 'nameEn', 'nameAr'], badge: 'isActived' },
  currencies: { name: 'name', suffix: 'symbol', badge: 'code' },
  companies: { name: 'cnName', subtitle: 'enName', badge: 'statusS' },
  countries: { name: 'cnName', subtitle: 'enName' },
  cities: { name: 'nameLc', subtitle: 'nameEn' },
  parameters: { name: 'paramName' }
}

export type ExtraColumn = {
  title: string
  width: number
  render: (row: ResourceRow, reload: () => void) => ReactNode
}

export function ResourcePage({
  resource,
  extraColumn,
  onChanged
}: {
  resource: ResourceDef
  extraColumn?: ExtraColumn
  onChanged?: () => void
}) {
  const suppliers = resource.key === 'suppliers'
  const [typeDraft, setTypeDraft] = useState<string>()
  const [suppType, setSuppType] = useState<string>()
  const queryButtonRef = useRef<HTMLButtonElement>(null)
  const [draft, setDraft] = useState('')
  const {
    rows,
    total,
    page,
    pageSize,
    keyword,
    syncPage,
    saveRow,
    syncing,
    setPage,
    setPageSize,
    setKeyword,
    loading,
    error,
    refresh
  } = usePagedList<ResourceRow>(
    (resource.apiRoot ?? '/bzss/api') + resource.path,
    suppliers && suppType ? new URLSearchParams({ suppType }).toString() : ''
  )
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [editing, setEditing] = useState<ResourceRow | null | undefined>(undefined)
  const countryField = resource.fields.find((field) => field.control === 'country')
  const countries = useCountries(Boolean(countryField))
  const fees = resource.key === 'fee-items' || resource.key === 'fee-units'
  const parameters = resource.key === 'parameters'
  const header = cardHeaders[resource.key]
  const widths: Record<string, number> = {
    code: 100,
    symbol: 90,
    feeUnitId: 190,
    isActived: 90,
    isReimb: 96,
    isBuy: 74,
    isSale: 74,
    suppType: 108,
    code2: 88,
    code3: 88,
    currency: 88,
    timeZone: 80,
    sortIndex: 80,
    isSysParam: 100,
    paramType: 110,
    paramValue: 240,
    statusS: 106,
    regDate: 120,
    legalMan: 106,
    cityName: 120,
    email: 200,
    countryId: 200
  }
  function afterDelete() {
    onChanged?.()
    refresh()
  }

  async function remove(row: ResourceRow) {
    try {
      await api(`${resource.apiRoot ?? '/bzss/api'}${resource.path}/${row.id}`, {
        method: 'DELETE'
      })
      message.success('删除成功')
      afterDelete()
    } catch (error) {
      message.error(error instanceof Error ? error.message : '删除失败')
    }
  }

  const fullWidthSearch = Boolean(header) && !parameters
  const nameFields = header ? [header.name].flat() : []
  const Editor = header ? CatalogEditor : ResourceDialog
  const emptyHint = emptyHints[resource.key]
  const emptyTitle = parameters ? '系统参数' : resource.title
  const empty =
    emptyHint && !error && !keyword.trim() && !loading && !syncing && !total ? (
      <div className={emptyView.empty}>
        <FileTextOutlined className={emptyView.document} aria-hidden />
        <h3>暂无{emptyTitle}</h3>
        <p>{emptyHint}</p>
        <Button type="link" icon={<PlusOutlined />} onClick={() => setEditing(null)}>
          添加第一条{emptyTitle}
        </Button>
      </div>
    ) : (
      <Empty
        image={<InboxOutlined className={styles.emptyImage} aria-hidden />}
        description="暂无数据"
      />
    )
  function renderValue(field: string, value: unknown) {
    if (fees && field === 'isActived')
      return <Tag color={value ? 'green' : undefined}>{value ? '已启用' : '已停用'}</Tag>
    const lookup = resource.fields.find((item) => item.name === field && item.control === 'lookup')
    if (lookup) {
      if (!lookup.options) return '加载中…'
      return lookup.options.find((option) => option.value === value)?.label ?? '单位不可用'
    }
    if (field !== countryField?.name) return displayValue(resource, field, value)
    if (value == null) return '—'
    if (countries.error) return '加载失败'
    if (!countries.options) return '加载中…'
    const country = countries.options.find((option) => option.value === value)
    return country ? <Tooltip title={country.label}>{country.label}</Tooltip> : '国家不可用'
  }
  const details =
    header &&
    resource.columns.filter(
      ({ dataIndex }) =>
        ![
          ...nameFields,
          header.suffix,
          header.subtitle,
          header.badge,
          'remark',
          ...(fees ? ['sortIndex'] : [])
        ].includes(dataIndex)
    )

  const columns: ListColumn<ResourceRow>[] = resource.columns.map(({ title, dataIndex }) => ({
    key: dataIndex,
    title,
    width: widths[dataIndex] ?? 160,
    render: (row) => renderValue(dataIndex, row[dataIndex])
  }))
  if (extraColumn)
    columns.push({
      key: 'extra',
      title: extraColumn.title,
      width: extraColumn.width,
      fixed: 'right',
      render: (row) => extraColumn.render(row, () => syncPage())
    })
  function rowName(row: ResourceRow) {
    return (
      nameFields
        .map((field) => row[field])
        .filter(Boolean)
        .join(' / ') || '未命名' + resource.title
    )
  }
  const cardContent = header
    ? (row: ResourceRow, buttons: ReactNode) => {
        const name = rowName(row)
        const subtitle = header.subtitle && row[header.subtitle]
        const badge = header.badge && row[header.badge]
        return (
          <>
            <div className={guide.identity}>
              <div>
                <strong dir="auto">{name}</strong>
                {header.suffix && Boolean(row[header.suffix]) && (
                  <bdi className={styles.nameSuffix}>{String(row[header.suffix])}</bdi>
                )}
                {Boolean(subtitle) && <small dir="auto">{String(subtitle)}</small>}
              </div>
              {parameters ? (
                <Tag color={row.isSysParam ? 'blue' : undefined}>
                  {row.isSysParam == null
                    ? '归属未设置'
                    : row.isSysParam
                      ? '系统参数'
                      : '非系统参数'}
                </Tag>
              ) : header.badge === 'isActived' ? (
                <Tag color={badge ? 'green' : undefined}>{badge ? '已启用' : '已停用'}</Tag>
              ) : (
                Boolean(badge) && (
                  <Tag color="blue" className={styles.cardBadge}>
                    {String(badge)}
                  </Tag>
                )
              )}
            </div>
            {parameters ? (
              <div className={styles.parameterValue}>
                <span>参数值</span>
                <span>{String(row.paramValue ?? '') || '—'}</span>
              </div>
            ) : details?.length ? (
              <dl className={styles.cardDetails}>
                {details.map(({ dataIndex, title }) => (
                  <div key={dataIndex}>
                    <dt>{title}</dt>
                    <dd dir="auto">
                      {row[dataIndex] == null || row[dataIndex] === ''
                        ? '—'
                        : renderValue(dataIndex, row[dataIndex])}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : null}
            {Boolean(row.remark) && <p>{String(row.remark)}</p>}
            <footer className={parameters ? styles.parameterFooter : undefined}>
              {parameters && <span>类型 {String(row.paramType || '—')}</span>}
              {(parameters || fees) && <small>排序 {String(row.sortIndex ?? '—')}</small>}
              {buttons}
            </footer>
          </>
        )
      }
    : undefined
  const addButton = (
    <Button
      type="primary"
      data-action="create"
      icon={<PlusOutlined aria-hidden />}
      disabled={loading || syncing}
      onClick={() => setEditing(null)}
    >
      新增
    </Button>
  )
  return (
    <section className={styles.page} aria-label={`${resource.title}管理`}>
      <DataList<ResourceRow>
        loading={loading}
        interactionBlocked={loading || syncing}
        {...(fullWidthSearch
          ? {
              onSearch: (value: string) => {
                setPage(1)
                setKeyword(value)
              },
              onCreate: () => setEditing(null)
            }
          : {
              focusReturnRef: queryButtonRef,
              filters: (
                <form
                  className={styles.searchBar}
                  data-suppliers={suppliers || undefined}
                  onSubmit={(event) => {
                    event.preventDefault()
                    setPage(1)
                    setKeyword(draft)
                    setSuppType(typeDraft)
                  }}
                >
                  {suppliers && <SuppTypeSelect filter value={typeDraft} onChange={setTypeDraft} />}
                  <Input
                    className={styles.keywordInput}
                    aria-label="关键字"
                    allowClear
                    placeholder="请输入关键字"
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                  />
                  <div className={styles.searchActions}>
                    <Button
                      ref={queryButtonRef}
                      type="primary"
                      data-action="query"
                      htmlType="submit"
                    >
                      查询
                    </Button>
                    <Button
                      onClick={() => {
                        setDraft('')
                        setTypeDraft(undefined)
                        setSuppType(undefined)
                        setPage(1)
                        setKeyword('')
                      }}
                    >
                      重置
                    </Button>
                    {addButton}
                  </div>
                </form>
              )
            })}
        toolbar={
          countries.error ? (
            <Button onClick={countries.retry} title={countries.error}>
              重新加载国家
            </Button>
          ) : undefined
        }
        dataSource={rows}
        columns={columns}
        selectedId={selectedId}
        onSelect={setSelectedId}
        empty={empty}
        resourceKey={resource.key}
        cardClassName={guide.card}
        cardContent={cardContent}
        onEdit={setEditing}
        onDelete={remove}
        actions={
          header
            ? (row, mobile) => (
                <Actions
                  resource={resource}
                  row={row}
                  labels={mobile}
                  name={rowName(row)}
                  edit={() => setEditing(row)}
                  removed={afterDelete}
                />
              )
            : undefined
        }
        page={{
          current: page,
          size: pageSize,
          total,
          onChange: (next, size) => {
            setPageSize(size)
            setPage(next)
          }
        }}
        error={error}
        retry={refresh}
      />
      {(!header || editing !== undefined) && (
        <Editor
          {...(header ? { mobileDrawer: true } : {})}
          resource={resource}
          editing={editing}
          countries={countries}
          onCancel={() => setEditing(undefined)}
          onSaved={(id, body, keepAdding) => {
            setEditing(keepAdding ? null : undefined)
            onChanged?.()
            if (suppliers && suppType) {
              syncPage()
            } else if (fees || suppliers) {
              syncPage(
                servicePageAfterSave(
                  { items: rows, total },
                  { keyword, size: pageSize },
                  editing ?? null,
                  { ...editing, ...body, id }
                )
              )
            } else if (!editing && resource.key === 'consignees') {
              // 收件人新增时后端同时生成文件记录及编号。
              syncPage()
            } else saveRow({ ...editing, ...body, id }, !editing)
          }}
        />
      )}
    </section>
  )
}

function displayValue(resource: ResourceDef, name: string, value: unknown) {
  if (typeof value === 'boolean') return value ? '是' : '否'
  const field = resource.fields.find((item) => item.name === name)
  if (field?.type === 'date' && typeof value === 'string') return value.slice(0, 10)
  return String(value ?? '')
}
