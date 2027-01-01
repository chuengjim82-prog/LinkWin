import { seaText } from '@/i18n/seaText'
import { useRef, useState } from 'react'
import { Button, Tooltip } from 'antd'
import { AuditOutlined, EditOutlined, EyeOutlined, GlobalOutlined } from '@ant-design/icons'
import DataList from '@shared/components/DataList'
import type { Options, SeaFilters as Filters, SeaSearch } from '@/types/Order/SeaOrder'
import { canEditOrder, isOrderReview, orderDetails } from './model'
import { useSeaColumns, type SeaRow } from './listColumns'
import { useSeaTable } from './DesktopTable'
import MobileCards from './MobileCards'
import SeaFilters from './SeaFilters'
import useSeaToolbar from './SeaToolbar'
import useSeaList from './useSeaList'
import useSeaText from './useSeaText'
import styles from './SeaList.module.css'

type Props = {
  options: Options
  optionsReady: boolean
  revision: number
  onDetail: (id: number, cid?: number) => void
  onMasar: (id: number) => void
  onReview: (id: number) => void
  onEdit: (id: number) => void
  onCreate: () => void
  onQueryChange: () => void
}

export default function SeaOrderList({
  options,
  optionsReady,
  revision,
  onDetail,
  onReview,
  onMasar,
  onEdit,
  onCreate,
  onQueryChange
}: Props) {
  const { ui, tr, base } = useSeaText()
  const queryRef = useRef<HTMLButtonElement>(null)
  const { query, setQuery, data, tabs, counts, viewport, loading, syncing, error, retry } =
    useSeaList(revision, options)
  const columns = useSeaColumns(query.scope, orderDetails(options, query.servTypeId).box)
  const byBox = query.scope === 'container'
  const masarLabel = tr('RecordMasar', '上网', 'Record MASAR', 'تسجيل MASAR')
  const reviewLabel = tr('Review', seaText('Review'), 'Review', 'مراجعة')
  const actionWidth = base === 'zh' ? 112 : 144
  const [draft, setDraft] = useState<Filters>({})
  const pending =
    (draft.numbers?.trim() || undefined) !== query.numbers ||
    (draft.containerNumbers?.trim() || undefined) !== query.containerNumbers
  const tools = useSeaToolbar({
    options,
    query,
    disabled: pending || !optionsReady || !data?.total || syncing || !!error,
    columns
  })
  const table = useSeaTable(columns.display, options, onDetail, viewport, actionWidth)
  function changeQuery(next: SeaSearch) {
    onQueryChange()
    setQuery(next)
  }
  function actions(row: SeaRow, mobile: boolean) {
    const editable = !byBox && canEditOrder(row.OrderStatus, row.OrderStage)
    const reviewable =
      !byBox &&
      options.canApprove &&
      isOrderReview({ Status1i: row.OrderStatus, Status2i: row.OrderStage })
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
        {reviewable && (
          <Tooltip title={mobile ? null : reviewLabel}>
            <Button
              type="text"
              size="small"
              aria-label={reviewLabel}
              icon={<AuditOutlined />}
              onClick={() => onReview(row.OrderId)}
            >
              {mobile && reviewLabel}
            </Button>
          </Tooltip>
        )}
        {!byBox && row.OrderStatus === 3 && row.OrderStage === 30 && (
          <Tooltip title={mobile ? null : masarLabel}>
            <Button
              type="text"
              size="small"
              aria-label={masarLabel}
              icon={<GlobalOutlined />}
              onClick={() => onMasar(row.OrderId)}
            >
              {mobile && masarLabel}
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
      actionHeaderExtra={<span className={styles.headerTools}>{tools}</span>}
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
          onCreate={onCreate}
          draft={draft}
          onDraftChange={setDraft}
          mobileActions={tools}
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
