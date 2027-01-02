import { seaText } from '@/i18n/seaText'
import { useRef, useState } from 'react'
import { Button, Tooltip } from 'antd'
import {
  AuditOutlined,
  EditOutlined,
  EyeOutlined,
  GlobalOutlined,
  FileDoneOutlined,
  ContainerOutlined
} from '@ant-design/icons'
import DataList from '@shared/components/DataList'
import type { Options, SeaFilters as Filters, SeaSearch } from '@/types/Order/SeaOrder'
import { canEditOrder, isOrderReview, orderDetails, statusDef } from './model'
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
  onDetail: (id: number, cid?: number, shortcut?: 'masar' | 'declare' | 'boxes') => void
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
    const stage = byBox ? row.ContainerStatus : row.OrderStage
    const def = statusDef(
      options,
      byBox ? 'ContainerStatus' : 'OrderStage',
      Number(stage),
      row.ServTypeId,
      byBox ? row.ContainerStatusId : row.Status2Id
    )
    const enabled = !def || (def.IsActived && !def.IsFinished)
    const registration = !byBox && enabled && row.OrderStatus === 3
    const process =
      orderDetails(options, row.ServTypeId).box &&
      (byBox || row.ContainerCount !== 0) &&
      ((row.OrderStatus === 4 &&
        def?.ObjectType === 2 &&
        enabled &&
        (def.NxStatusiY || def.NxStatusiN)) ||
        (row.OrderStatus === 30 &&
          [30, 40, 50].includes(Number(row.OrderStage)) &&
          (!byBox || ![95, 100].includes(Number(stage)))))
    function action(label: string, icon: React.ReactNode, click: () => void) {
      return (
        <Tooltip title={mobile ? null : label}>
          <Button type="text" size="small" aria-label={label} icon={icon} onClick={click}>
            {mobile && label}
          </Button>
        </Tooltip>
      )
    }
    const processLabel = byBox
      ? tr('ProcessContainer', '处理此柜', 'Process', 'معالجة الحاوية')
      : tr('ProcessBoxes', '货柜操作', 'Process containers', 'معالجة الحاويات')
    return (
      <>
        {editable &&
          enabled &&
          action(ui('Button.Edit'), <EditOutlined />, () => onEdit(row.OrderId))}
        {reviewable &&
          enabled &&
          action(reviewLabel, <AuditOutlined />, () => onReview(row.OrderId))}
        {registration &&
          stage === 30 &&
          action(masarLabel, <GlobalOutlined />, () => onDetail(row.OrderId, undefined, 'masar'))}
        {registration &&
          stage === 31 &&
          action(
            tr('RecordDeclaration', '申报', 'Declare', 'تقديم البيان'),
            <FileDoneOutlined />,
            () => onDetail(row.OrderId, undefined, 'declare')
          )}
        {!!process &&
          action(
            def?.DisplayName ? def.DisplayName + ' · ' + processLabel : processLabel,
            <ContainerOutlined />,
            () => onDetail(row.OrderId, row.ContainerId, 'boxes')
          )}
        {action(ui('Button.Details'), <EyeOutlined />, () =>
          onDetail(row.OrderId, row.ContainerId)
        )}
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
