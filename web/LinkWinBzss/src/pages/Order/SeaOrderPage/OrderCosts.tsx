import AttachmentLink from './AttachmentLink'
import SelectableTable from '@shared/components/DataList/SelectableTable'
import { useEffect, useState, type ReactNode } from 'react'
import { FormOutlined } from '@ant-design/icons'
import { Alert, Button, Empty, Space, Tag, Tooltip } from 'antd'
import { loadOrderCostOptions } from '@/api/Basc/Option'
import type { OptionItem } from '@/types/Basc/Option'
import { seaText } from '@/i18n/seaText'
import { format, type Detail, type Options, type Row } from './model'
import type { Edit } from './Command'
import useSeaText from './useSeaText'
import styles from './OrderCosts.module.css'

export function useCostOptions() {
  const { base, langCode } = useSeaText()
  const [data, setData] = useState<OptionItem[][]>()
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    Promise.all([
      loadOrderCostOptions('OrderObjType'),
      loadOrderCostOptions('OrderCostStatus'),
      loadOrderCostOptions('PayFeeType')
    ]).then(
      (result) => {
        if (active) setData(result)
      },
      () => {
        if (active) setFailed(true)
      }
    )
    return () => {
      active = false
    }
  }, [attempt, langCode])
  const choices = (index: number, codes: number[]) =>
    (data?.[index] ?? [])
      .filter((row) => codes.some((code) => String(code) === row.itemCode))
      .map((row) => ({
        value: Number(row.itemCode),
        label: row.names?.[base] || row.displayName || row.names?.zh || row.itemCode
      }))
  const objects = choices(0, [1, 2])
  const statuses = choices(1, [0, 1, 2, 3, 4])
  const payTypes = choices(2, [1, 2, 3])
  return {
    objects,
    statuses,
    payTypes,
    failed:
      failed ||
      (!!data && (objects.length !== 2 || statuses.length !== 5 || payTypes.length !== 3)),
    retry: () => {
      setFailed(false)
      setAttempt((n) => n + 1)
    }
  }
}

export const canHandleCosts = (status: number) =>
  [1, 2, 3, 4, 8, 10, 20, 30, 40, 90].includes(status)

function actions(row: Row, approve: boolean, financeEnabled: boolean) {
  if (row.CostStatusi === 0 || row.CostStatusi === 4)
    return [row.PayFeeType === 2 ? 'feeCustomer' : 'feeApply']
  if (!approve) return []
  if (row.CostStatusi === 1) return ['feeApprove', 'feeReturn']
  if (row.CostStatusi === 2 && !financeEnabled) return ['feePaid']
  return []
}

export default function OrderCosts({
  d,
  o,
  edit,
  dictionary,
  reviewing,
  hint,
  add
}: {
  d: Detail
  o: Options
  edit: (value: Edit) => void
  dictionary: ReturnType<typeof useCostOptions>
  reviewing: boolean
  hint?: string
  add: ReactNode
}) {
  const { tr, actionLabel, label, ui } = useSeaText()
  const { objects, statuses, payTypes, failed, retry } = dictionary
  const canHandle = canHandleCosts(Number(d.header.Status1i))
  const totals = new Map<string, number>()
  for (const row of d.costs) {
    if (!row.Currency || !row.Amount) continue
    const type = payTypes.find((x) => x.value === row.PayFeeType)?.label ?? row.PayFeeType
    const key = type + ' · ' + row.Currency
    totals.set(key, (totals.get(key) ?? 0) + Math.round(Number(row.Amount) * 100))
  }
  const rows = d.costs.map((row) => {
    const box = row.ObjType === 2 ? d.boxes.find((b) => b.Id === row.ObjectId) : undefined
    const available =
      canHandle && (row.ObjType === 1 || box)
        ? actions(row, o.canApprove, !!d.header.FinanceEnabled)
        : []
    const name = row.FeeName || format(row, 'FeeItemId', o, d)
    const object = objects.find((x) => x.value === row.ObjType)?.label ?? row.ObjType
    const status = statuses.find((x) => x.value === row.CostStatusi)?.label ?? row.CostStatusi
    const payment = payTypes.find((x) => x.value === row.PayFeeType)?.label ?? row.PayFeeType
    const supplier = row.SupplierName || row.SupplierCode || format(row, 'SupplierId', o, d)
    const stage =
      row.StageName || row.ServStatusId || tr('AnyFeeStage', '不限定阶段', 'Any stage', 'أي مرحلة')
    const subject =
      row.ObjType === 2
        ? box?.ContainerNo || '#' + row.ObjectId
        : d.bill?.WaybillNo || d.header.OrderNo
    return {
      id: String(row.Id),
      controlWidth: available.length > 1 ? 165 : available.some((a) => a !== 'feeApply') ? 130 : 80,
      details: (
        <div className={styles.details}>
          <Space wrap size={6}>
            <strong>{name}</strong>
            {row.IsRequired && (
              <Tag color="error">{tr('MandatoryFee', '必缴', 'Required', 'إلزامي')}</Tag>
            )}
            <Tag
              color={
                ['default', 'warning', 'processing', 'success', 'error'][Number(row.CostStatusi)]
              }
            >
              {status}
            </Tag>
            <span>{payment}</span>
          </Space>
          <Space wrap size={12}>
            <span>
              {object} · <bdi>{subject}</bdi>
            </span>
            <span>{stage}</span>
            {!!row.SupplierId && (
              <span>
                {label('SupplierId')} · {supplier}
              </span>
            )}
          </Space>
          {row.ApplyNo && (
            <Space wrap size={10}>
              <bdi>{row.ApplyNo}</bdi>
              <span>{row.ApplyUserName}</span>
              <bdi>{row.PayMethod}</bdi>
              {row.SadadNo && <bdi>SADAD · {row.SadadNo}</bdi>}
              {!!row.InvoiceFileId && (
                <AttachmentLink
                  row={{ FormFileId: row.InvoiceFileId, FileNameO: row.InvoiceFileName }}
                />
              )}
            </Space>
          )}
          {row.Remark && <span>{row.Remark}</span>}
          {row.ReturnReason && (
            <span className={styles.returnReason}>
              {tr('ReturnDocsReason', '退回原因', 'Reason for return', 'سبب الإرجاع')} ·{' '}
              {row.ReturnReason}
            </span>
          )}
        </div>
      ),
      amount: (
        <strong>
          <bdi>{row.Amount ? row.Currency + ' ' + Number(row.Amount).toFixed(2) : '—'}</bdi>
        </strong>
      ),
      controls: (
        <Space wrap className={styles.actions}>
          {available.map((action) => {
            const title = actionLabel(action)
            const apply = action === 'feeApply'
            return (
              <Tooltip key={action} title={apply ? title : null}>
                <Button
                  aria-label={title}
                  aria-haspopup={apply ? 'dialog' : undefined}
                  className={apply ? styles.applyIcon : undefined}
                  icon={apply ? <FormOutlined aria-hidden /> : undefined}
                  danger={action === 'feeReturn'}
                  type={apply || action === 'feeReturn' ? 'default' : 'primary'}
                  onClick={() => edit({ action, box, row, payTypes })}
                >
                  {apply ? null : title}
                </Button>
              </Tooltip>
            )
          })}
        </Space>
      )
    }
  })
  return (
    <>
      {failed && (
        <Alert
          type="warning"
          showIcon
          title={tr(
            'FeeOptionError',
            '费用选项不完整，请重新加载',
            'Some fee options are missing. Reload to retry.',
            'بعض خيارات الرسوم مفقودة. أعد التحميل.'
          )}
          action={<Button onClick={retry}>{seaText('Reload')}</Button>}
        />
      )}
      <div className={styles.summary}>
        <div className={styles.overview}>
          {hint && <span>{hint}</span>}
          {totals.size > 0 && (
            <Space wrap>
              {[...totals].map(([key, value]) => (
                <Tag key={key}>
                  {key} {(value / 100).toFixed(2)}
                </Tag>
              ))}
            </Space>
          )}
        </div>
        {canHandle && add}
      </div>
      {!d.costs.length && <Empty description={seaText('EmptyRecord')} />}
      {reviewing && rows.length > 0 ? (
        <SelectableTable<(typeof rows)[number], string>
          className={styles.costTable}
          rowKey={(row) => row.id}
          size="small"
          pagination={false}
          scroll={{ x: 620 }}
          dataSource={rows}
          columns={[
            { title: seaText('Costs'), dataIndex: 'details' },
            { title: label('Amount'), dataIndex: 'amount', width: 132 },
            {
              title: ui('Button.Actions'),
              dataIndex: 'controls',
              width: rows.reduce((width, row) => Math.max(width, row.controlWidth), 80),
              align: 'center',
              fixed: 'end'
            }
          ]}
        />
      ) : (
        rows.map((row) => (
          <div key={row.id} className={styles.cost}>
            {row.details}
            {row.amount}
            {row.controls}
          </div>
        ))
      )}
    </>
  )
}
