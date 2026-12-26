import { useRef } from 'react'
import { Button, Tooltip } from 'antd'
import { EditOutlined, EyeOutlined } from '@ant-design/icons'
import DataList from '@shared/components/DataList'
import type { Options, SeaSearch } from '@/types/seaOrder'
import { canEditOrder } from './model'
import { useSeaColumns, type SeaRow } from './listColumns'
import { useSeaTable } from './DesktopTable'
import MobileCards from './MobileCards'
import SeaFilters from './SeaFilters'
import SeaToolbar from './SeaToolbar'
import useSeaList from './useSeaList'
import useSeaText from './useSeaText'
import styles from './SeaList.module.css'

type Props = {
  options: Options
  optionsReady: boolean
  revision: number
  onDetail: (id: number, cid?: number) => void
  onEdit: (id: number) => void
  onCreate: () => void
  onQueryChange: () => void
}

export default function SeaOrderList({
  options,
  optionsReady,
  revision,
  onDetail,
  onEdit,
  onCreate,
  onQueryChange
}: Props) {
  const { ui, tr, base } = useSeaText()
  const queryRef = useRef<HTMLButtonElement>(null)
  const { query, setQuery, data, tabs, counts, viewport, loading, syncing, error, retry } =
    useSeaList(revision, options)
  const columns = useSeaColumns(query.scope)
  const byBox = query.scope === 'container'
  const actionWidth = byBox && base !== 'zh' ? 132 : 102
  const table = useSeaTable(columns.display, options, onDetail, viewport, actionWidth)
  function changeQuery(next: SeaSearch) {
    onQueryChange()
    setQuery(next)
  }
  function actions(row: SeaRow, mobile: boolean) {
    const editable = !byBox && canEditOrder(row.OrderStatus, row.OrderStage)
    const process =
      byBox && row.OrderStatus === 30 && row.ContainerStatus !== 95 && row.ContainerStatus !== 100
    const details = process
      ? tr('ProcessContainer', '处理此柜', 'Process', 'معالجة الحاوية')
      : ui('Button.Details')
    return (
      <>
        {editable && (
          <Tooltip title={mobile ? null : ui('Button.Edit')}>
            <Button
              type="text"
              size="small"
              aria-label={ui('Button.Edit')}
              icon={<EditOutlined />}
              onClick={() => onEdit(row.OrderId)}
            >
              {mobile && ui('Button.Edit')}
            </Button>
          </Tooltip>
        )}
        <Tooltip title={mobile || process ? null : details}>
          <Button
            type={process ? 'link' : 'text'}
            size="small"
            aria-label={details}
            icon={process ? undefined : <EyeOutlined />}
            onClick={() => onDetail(row.OrderId, row.ContainerId)}
          >
            {(mobile || process) && details}
          </Button>
        </Tooltip>
      </>
    )
  }

  return (
    <DataList<SeaRow>
      resourceKey={byBox ? 'sea-containers' : 'sea-orders'}
      columnSettings={false}
      stickyHeader
      tableViewportRef={viewport}
      focusReturnRef={queryRef}
      filters={
        <SeaFilters
          options={options}
          tabs={tabs}
          query={query}
          queryRef={queryRef}
          counts={counts}
          onSearch={changeQuery}
          actions={(pending) => (
            <SeaToolbar
              options={options}
              query={query}
              total={data?.total}
              disabled={pending || !optionsReady || !data?.total || syncing || !!error}
              columns={columns}
              onCreate={onCreate}
            />
          )}
        />
      }
      dataSource={data?.items ?? []}
      columns={table.columns}
      cardClassName={styles.card}
      cardContent={(row, buttons) => (
        <MobileCards
          row={row}
          options={options}
          visible={columns.visible}
          scope={query.scope}
          actions={buttons}
          cell={table.cell}
        />
      )}
      actions={actions}
      actionWidth={actionWidth}
      loading={loading}
      interactionBlocked={loading || syncing || !!error}
      error={error}
      retry={retry}
      page={{
        current: query.page,
        size: query.size,
        total: data?.total ?? 0,
        onChange: (page, size) => changeQuery({ ...query, page, size })
      }}
    />
  )
}
