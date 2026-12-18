import DesktopTable from './ResourcePage/DesktopTable'
import MobileCards from './ResourcePage/MobileCards'
import { servicePageAfterSave } from './serviceList'
import { usePagedList } from '@/components/usePagedList'
import { useRef, useState, type ReactNode } from 'react'
import { Button, Empty, Input, Pagination, Spin, Tag, Tooltip, message } from 'antd'
import { FileTextOutlined, InboxOutlined, PlusOutlined, SearchOutlined } from '@ant-design/icons'
import { api } from '@/api'
import { useCountries } from '@/components/CountrySelect'
import DataListLayout from '@/components/DataListLayout'
import useMediaQuery from '@/components/useMediaQuery'
import { useTableViewport } from '@/components/useTableViewport'
import type { ResourceDef } from '@/resources'
import { ResourceDialog } from './ResourceDialog'
import { CatalogEditor } from './CatalogControls'
import emptyView from './CgBjTemplatePage.module.css'
import guide from './ServicesPage.module.css'
import styles from './ResourcePage.module.css'

export type ResourceRow = { id: number } & Record<string, unknown>

const emptyHints: Partial<Record<string, string>> = {
  parameters: '添加参数名称、参数值和类型',
  'fee-items': '填写费用名称并选择费用单位',
  'fee-units': '添加费用单位的中文、英文和阿文名称'
}

export type ResourceListProps = {
  resource: ResourceDef
  rows: ResourceRow[]
  nameFields: string[]
  renderValue: (field: string, value: unknown) => ReactNode
  empty: ReactNode
  setEditing: (row: ResourceRow) => void
  afterDelete: () => void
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
  } = usePagedList<ResourceRow>((resource.apiRoot ?? '/bzss/api') + resource.path)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [editing, setEditing] = useState<ResourceRow | null | undefined>(undefined)
  const countryField = resource.fields.find((field) => field.control === 'country')
  const countries = useCountries(Boolean(countryField))
  const fees = resource.key === 'fee-items' || resource.key === 'fee-units'
  const parameters = resource.key === 'parameters'
  const header = cardHeaders[resource.key]
  const mobile = useMediaQuery('(max-width: 767px)')
  const showCards = header && mobile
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
  const fieldWidth = (field: string) => (header ? (widths[field] ?? 160) : 160)
  const tableWidth = resource.columns.reduce(
    (sum, column) => sum + fieldWidth(column.dataIndex),
    112 + (extraColumn?.width ?? 0)
  )
  const { viewportRef, scrollbarRef, scrollWidth, isOverflowing } = useTableViewport(
    showCards ? 0 : tableWidth,
    rows
  )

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
        description={
          error ? (
            <span role="alert">
              {error} <Button onClick={refresh}>重新加载</Button>
            </span>
          ) : (
            '暂无数据'
          )
        }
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
  const listProps = { resource, rows, nameFields, renderValue, empty, setEditing, afterDelete }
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
      <DataListLayout
        loading={loading}
        interactionBlocked={loading || syncing}
        focusReturnRef={queryButtonRef}
        tableViewportRef={viewportRef}
        filters={
          <form
            className={fullWidthSearch ? guide.search : styles.searchBar}
            data-cards={header ? true : undefined}
            onSubmit={(event) => {
              event.preventDefault()
              setPage(1)
              setKeyword(draft)
            }}
          >
            <Input
              className={fullWidthSearch ? undefined : styles.keywordInput}
              aria-label="关键字"
              allowClear
              placeholder="请输入关键字"
              value={draft}
              onChange={(event) => {
                setDraft(event.target.value)
                if (fullWidthSearch && !event.target.value) {
                  setPage(1)
                  setKeyword('')
                }
              }}
            />
            {fullWidthSearch ? (
              <>
                <Button
                  ref={queryButtonRef}
                  data-action="query"
                  htmlType="submit"
                  aria-label="查询"
                  title="查询"
                  icon={<SearchOutlined />}
                />
                {addButton}
              </>
            ) : (
              <div className={styles.searchActions}>
                <Button ref={queryButtonRef} type="primary" data-action="query" htmlType="submit">
                  查询
                </Button>
                <Button
                  onClick={() => {
                    setDraft('')
                    setPage(1)
                    setKeyword('')
                  }}
                >
                  重置
                </Button>
                {addButton}
              </div>
            )}
          </form>
        }
        toolbar={
          countries.error ? (
            <Button onClick={countries.retry} title={countries.error}>
              重新加载国家
            </Button>
          ) : undefined
        }
        table={
          showCards ? (
            <MobileCards {...listProps} header={header} parameters={parameters} fees={fees} />
          ) : (
            <DesktopTable
              {...listProps}
              header={header}
              extraColumn={extraColumn}
              fieldWidth={fieldWidth}
              tableWidth={tableWidth}
              selectedId={selectedId}
              setSelectedId={setSelectedId}
              syncPage={syncPage}
              remove={remove}
            />
          )
        }
        horizontalScrollbar={
          !showCards && (
            <div
              ref={scrollbarRef}
              className={styles.horizontalScroll}
              data-overflow={isOverflowing ? 'true' : 'false'}
              role="region"
              aria-label="表格横向滚动"
              tabIndex={isOverflowing ? 0 : -1}
            >
              <div className={styles.horizontalScrollContent} style={{ width: scrollWidth }} />
            </div>
          )
        }
        pagination={
          total > 0 ? (
            <Pagination
              size="small"
              current={page}
              pageSize={pageSize}
              total={total}
              showSizeChanger
              showQuickJumper
              disabled={loading || syncing}
              showTotal={(count, range) => `第 ${range[0]}–${range[1]} 条 / 总共 ${count} 条`}
              onChange={(nextPage, nextSize) => {
                setPageSize(nextSize)
                setPage(nextSize === pageSize ? nextPage : 1)
              }}
            />
          ) : null
        }
        loadingOverlay={
          loading ? (
            <div className={styles.loadingMask} role="status">
              <Spin size="large" />
              <span>正在加载中</span>
            </div>
          ) : null
        }
      />
      {(!header || editing !== undefined) && (
        <Editor
          {...(header ? { mobileDrawer: true } : {})}
          resource={resource}
          editing={editing}
          countries={countries}
          onCancel={() => setEditing(undefined)}
          onSaved={(id, body, keepAdding) => {
            if (!keepAdding) setEditing(undefined)
            onChanged?.()
            if (fees) {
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
