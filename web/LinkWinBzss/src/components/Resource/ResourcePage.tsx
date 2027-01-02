import { deleteResource, resourcePath } from '@/api/Common/Resource'
import { useFunctionAccess } from '@shared/useFunctionAccess'
import SearchBar from '@shared/components/SearchBar'
import MultiLangText from '@shared/components/MultiLangText'
import useLanguage from '@shared/i18n/useLanguage'
import DataList, { type ListColumn } from '@shared/components/DataList'
import { servicePageAfterSave } from './serviceList'
import { usePagedList } from '@/components/usePagedList'
import { useMemo, useRef, useState, type ReactNode } from 'react'
import { Button, Empty, Tag, Tooltip, message } from 'antd'
import { FileTextOutlined, InboxOutlined, PlusOutlined } from '@ant-design/icons'
import { useCountries } from '@/components/CountrySelect'
import type { ResourceDef } from '@/resources'
import { ResourceDialog } from './ResourceDialog'
import { Actions, CatalogEditor } from './CatalogControls'
import emptyView from '@/components/Quote/CgBjTemplatePage.module.css'
import guide from '@/components/Service/ServicesPage.module.css'
import styles from './ResourcePage.module.css'

import type { ResourceRow } from '@/types/Common/Resource'
export type { ResourceRow } from '@/types/Common/Resource'

export type CardHeader = {
  name: string | string[]
  subtitle?: string
  suffix?: string
  badge?: string
}

export type ExtraColumn = {
  title: string
  width: number
  render: (row: ResourceRow, reload: () => void) => ReactNode
}

type ResourcePageProps = {
  resource: ResourceDef
  cardHeader?: CardHeader
  columnWidths?: Record<string, number>
  extraColumn?: ExtraColumn
  desktopColumns?: (columns: ListColumn<ResourceRow>[]) => ListColumn<ResourceRow>[]
  mobileCardClass?: string | undefined
  drawerEditor?: boolean
  mobileCard?: (
    row: ResourceRow,
    buttons: ReactNode,
    columns: ListColumn<ResourceRow>[]
  ) => ReactNode
  onChanged?: () => void
}

export function ResourcePage(props: ResourcePageProps) {
  const list = usePagedList<ResourceRow>(resourcePath(props.resource))
  return <ResourceList {...props} list={list} />
}

export function ResourceList({
  list,
  resource: definition,
  cardHeader: header,
  columnWidths,
  extraColumn,
  mobileCard,
  desktopColumns,
  mobileCardClass,
  drawerEditor = false,
  onChanged
}: ResourcePageProps & {
  list: ReturnType<typeof usePagedList<ResourceRow>>
}) {
  const can = useFunctionAccess()
  const { ui, langCode, defaultCode, reference } = useLanguage()
  const pageText = useMemo(() => reference.page(definition.path), [definition.path, reference])
  const resource = useMemo(
    () =>
      pageText
        ? {
            ...definition,
            title: pageText.title,
            columns: definition.columns.map((column) => ({
              ...column,
              title: pageText.field(column.dataIndex, column.title)
            })),
            fields: definition.fields.map((field) => ({
              ...field,
              label: pageText.field(field.name, field.label)
            }))
          }
        : definition,
    [definition, pageText]
  )
  const queryButtonRef = useRef<HTMLButtonElement>(null)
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
    search,
    loading,
    error,
    refresh
  } = list
  const [draft, setDraft] = useState(keyword)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [editing, setEditing] = useState<ResourceRow | null | undefined>(undefined)
  const countryField = resource.fields.find((field) => field.control === 'country')
  const countries = useCountries(Boolean(countryField))
  const fees = resource.key === 'fee-items' || resource.key === 'fee-units'
  const widths: Record<string, number> = {
    code: 100,
    names: 240,
    isActived: 90,
    sortIndex: 80,
    nameEn: 210,
    nameLc: 210,
    email: 200,
    countryId: 200
  }
  function afterDelete() {
    onChanged?.()
    refresh()
  }

  async function remove(row: ResourceRow) {
    try {
      await deleteResource(resource, row.id)
      message.success(ui('Message.Deleted'))
      afterDelete()
    } catch (error) {
      message.error(error instanceof Error ? error.message : ui('Message.DeleteFailed'))
    }
  }

  const fullWidthSearch = Boolean(header)
  const nameFields = header ? [header.name].flat() : []
  const useDrawerEditor =
    drawerEditor || Boolean(header) || (resource.key === 'consignees' && editing === null)
  const Editor = useDrawerEditor ? CatalogEditor : ResourceDialog
  const feePage = resource.key === 'fee-items' ? 'FeeItem' : 'FeeUnit'
  const empty =
    fees && !error && !keyword.trim() && !loading && !syncing && !total ? (
      <div className={emptyView.empty}>
        <FileTextOutlined className={emptyView.document} aria-hidden />
        <h3>{reference.text(`${feePage}.Empty`)}</h3>
        <p>{reference.text(`${feePage}.Hint`)}</p>
        {can('create') && (
          <Button type="link" icon={<PlusOutlined />} onClick={() => setEditing(null)}>
            {reference.text(`${feePage}.First`)}
          </Button>
        )}
      </div>
    ) : (
      <Empty
        image={<InboxOutlined className={styles.emptyImage} aria-hidden />}
        description={ui('Button.Empty')}
      />
    )
  function renderValue(field: string, value: ResourceRow[string]) {
    if (field === 'names')
      return (
        <MultiLangText
          value={value && typeof value === 'object' && !Array.isArray(value) ? value : {}}
          mode="subtitle"
        />
      )
    if ((fees || resource.key === 'city-stations') && field === 'isActived')
      return (
        <Tag color={value ? 'green' : undefined}>
          {value ? ui('Form.Enabled') : ui('Form.Disabled')}
        </Tag>
      )
    const lookup = resource.fields.find((item) => item.name === field && item.control === 'lookup')
    if (lookup) {
      if (!lookup.options) return ui('Message.LoadingHint')
      return (
        lookup.options.find((option) => option.value === value)?.label ??
        reference.text(field === 'cityId' ? 'CityStation.Unavailable' : 'FeeUnit.Unavailable')
      )
    }
    if (typeof value === 'boolean') return ui(value ? 'Form.Yes' : 'Form.No')
    if (field !== countryField?.name) return displayValue(resource, field, value)
    if (value == null) return '—'
    if (countries.error) return ui('Message.LoadFailed')
    if (!countries.options) return ui('Message.LoadingHint')
    const country = countries.options.find((option) => option.value === value)
    return country ? (
      <Tooltip title={country.label}>{country.label}</Tooltip>
    ) : (
      reference.text('Country.Unavailable')
    )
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

  const basicColumns: ListColumn<ResourceRow>[] = resource.columns.map(({ title, dataIndex }) => ({
    key: dataIndex,
    title,
    width: columnWidths?.[dataIndex] ?? widths[dataIndex] ?? 160,
    render: (row) => renderValue(dataIndex, row[dataIndex])
  }))
  const columns = desktopColumns ? desktopColumns(basicColumns) : basicColumns
  if (extraColumn)
    columns.push({
      key: 'extra',
      title: extraColumn.title,
      width: extraColumn.width,
      fixed: 'right',
      render: (row) => extraColumn.render(row, () => syncPage())
    })
  function rowName(row: ResourceRow) {
    if (header?.name === 'names') {
      const names = row.names
      return (
        names?.[langCode] ||
        names?.[defaultCode] ||
        names?.zh ||
        (pageText ? '#' + row.id : ui('Form.UnnamedEntity', { name: resource.title }))
      )
    }
    return (
      nameFields
        .map((field) => displayValue(resource, field, row[field]))
        .filter(Boolean)
        .join(' / ') || ui('Form.UnnamedEntity', { name: resource.title })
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
                {header.name === 'names' && !header.suffix ? (
                  renderValue('names', row.names)
                ) : (
                  <strong dir="auto">{name}</strong>
                )}
                {header.suffix && Boolean(row[header.suffix]) && (
                  <bdi className={styles.nameSuffix}>
                    {displayValue(resource, header.suffix, row[header.suffix])}
                  </bdi>
                )}
                {Boolean(subtitle) && (
                  <small dir="auto">
                    {displayValue(resource, header.subtitle ?? '', subtitle)}
                  </small>
                )}
              </div>
              {header.badge === 'isActived' ? (
                <Tag color={badge ? 'green' : undefined}>
                  {badge ? ui('Form.Enabled') : ui('Form.Disabled')}
                </Tag>
              ) : (
                Boolean(badge) && (
                  <Tag color="blue" className={styles.cardBadge}>
                    {displayValue(resource, header.badge ?? '', badge)}
                  </Tag>
                )
              )}
            </div>
            {details?.length ? (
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
            <footer>
              {fees && (
                <small>
                  {reference.text(`${feePage}.sortIndex`)} {String(row.sortIndex ?? '—')}
                </small>
              )}
              {buttons}
            </footer>
          </>
        )
      }
    : undefined
  // 新建表单不依赖当前页。查询防抖恰好在按下和松开之间结束时也要保留本次点击。
  const addButton = can('create') && (
    <Button
      type="primary"
      data-action="create"
      icon={<PlusOutlined aria-hidden />}
      disabled={syncing}
      onClick={() => setEditing(null)}
    >
      {ui('Button.Create')}
    </Button>
  )
  return (
    <section
      className={styles.page}
      data-page={resource.key}
      aria-label={pageText?.manage ?? ui('Form.Manage', { name: resource.title })}
    >
      <DataList<ResourceRow>
        loading={loading}
        interactionBlocked={loading || syncing}
        {...(fullWidthSearch
          ? {
              defaultKeyword: keyword,
              onSearch: search,
              onCreate: () => setEditing(null)
            }
          : {
              focusReturnRef: queryButtonRef,
              filters: (
                <SearchBar
                  singleRow={resource.key === 'consignees' || resource.key === 'customers'}
                  value={draft}
                  onChange={setDraft}
                  queryRef={queryButtonRef}
                  onSearch={search}
                  onReset={() => search('')}
                  actions={addButton}
                />
              )
            })}
        toolbar={
          countries.error ? (
            <Button onClick={countries.retry} title={countries.error}>
              {ui('Message.ReloadCountry')}
            </Button>
          ) : undefined
        }
        dataSource={rows}
        columns={columns}
        selectedId={selectedId}
        onSelect={setSelectedId}
        empty={empty}
        resourceKey={resource.key}
        cardClassName={mobileCardClass ?? guide.card}
        cardContent={mobileCard ? (row, buttons) => mobileCard(row, buttons, columns) : cardContent}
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
      {(!useDrawerEditor || editing !== undefined) && (
        <Editor
          {...(useDrawerEditor ? { mobileDrawer: true } : {})}
          resource={resource}
          editing={editing}
          countries={countries}
          onCancel={() => setEditing(undefined)}
          onSaved={(id, body, keepAdding) => {
            setEditing(keepAdding ? null : undefined)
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

function displayValue(resource: ResourceDef, name: string, value: ResourceRow[string]) {
  const field = resource.fields.find((item) => item.name === name)
  if (field?.type === 'date' && typeof value === 'string') return value.slice(0, 10)
  return value && typeof value === 'object'
    ? Object.values(value).filter(Boolean).join(' / ')
    : String(value ?? '')
}
