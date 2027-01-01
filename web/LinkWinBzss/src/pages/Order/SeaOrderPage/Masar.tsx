import { Alert, Button, Space, message } from 'antd'
import { useEffect, useState } from 'react'
import { loadMasarNotices, loadSeaOrder } from '@/api/Order/SeaOrder'
import { formatInstant } from '@shared/timeZone'
import { newRequestId, post, type Detail, type Row } from './model'
import useSeaText from './useSeaText'

const labels: Record<string, [string, string, string]> = {
  Pending: ['尚未上网', 'Not online yet', 'لم يظهر بعد'],
  Confirm: [
    '已上网，请核对时间并登记',
    'Online. Verify the time and register',
    'تم الظهور، تحقق من الوقت وسجّل'
  ],
  Multiple: ['多条匹配，请人工核实', 'Multiple matches', 'نتائج متعددة'],
  MissingTime: [
    '时间或时区不明确',
    'Time or offset unknown',
    'الوقت أو المنطقة الزمنية غير معروفة'
  ],
  Invalid: ['请修正提单号', 'Correct the bill number', 'صحح رقم البوليصة'],
  Mismatch: ['提单身份不匹配', 'Bill mismatch', 'البوليصة غير مطابقة'],
  Limited: ['查询限流', 'Rate limited', 'تم تقييد الطلبات'],
  Timeout: ['查询超时', 'Timed out', 'انتهت المهلة'],
  Unauthorized: ['授权失效，已暂停', 'Authorization expired', 'انتهى التفويض'],
  Unknown: ['响应异常，已暂停', 'Unexpected response', 'استجابة غير متوقعة'],
  Unavailable: ['服务不可用', 'Unavailable', 'الخدمة غير متاحة'],
  Documents: ['请补齐附件及审核', 'Complete document review', 'استكمل مراجعة المستندات'],
  Costs: ['请核对必缴费用', 'Check required fees', 'تحقق من الرسوم المطلوبة'],
  Blocked: ['登记受阻，请核对订单', 'Check order before registration', 'تحقق من الطلب قبل التسجيل'],
  Registered: ['登记成功', 'Registered', 'تم التسجيل']
}

function Result({ code }: { code: unknown }) {
  const { tr } = useSeaText()
  const value = labels[String(code)]
  return value ? tr('Masar' + String(code), ...value) : '—'
}
const at = (v: Row[string] | undefined) => (v ? formatInstant(String(v)) : '—')

export function MasarCheck({
  order,
  busy,
  setBusy,
  fill
}: {
  order: Detail
  busy: boolean
  setBusy: (value: boolean) => void
  fill: (time: string) => void
}) {
  const { tr } = useSeaText()
  const [bill, setBill] = useState(order.bill)
  async function lookup() {
    setBusy(true)
    try {
      const id = Number(order.header.Id)
      await post<number>('command', {
        action: 'masarQuery',
        orderId: id,
        rowVer: order.header.RowVer,
        requestId: newRequestId(),
        values: {}
      })
      const next = await loadSeaOrder(id)
      if (next.header.RowVer !== order.header.RowVer)
        throw new Error(
          tr(
            'Changed',
            '订单已更新，请重新打开',
            'Reopen the updated order',
            'أعد فتح الطلب المحدّث'
          )
        )
      setBill(next.bill)
      if (next.bill?.MasarCandidateAt) fill(at(next.bill.MasarCandidateAt))
    } catch (e) {
      message.error(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Alert
      type="info"
      title={
        <Space wrap>
          <bdi>{bill?.WaybillNo}</bdi>
          <Result code={bill?.MasarCheckMsg} />
        </Space>
      }
      description={
        <>
          <div>
            {tr('LastLookup', '上次查询', 'Last check', 'آخر استعلام')} · {at(bill?.MasarCheckAt)}
          </div>
          <div>
            {tr('NextLookup', '下次查询', 'Next check', 'الاستعلام التالي')} ·{' '}
            {at(bill?.MasarNextAt)}
          </div>
          <div>
            {tr('Candidate', '候选上网时间', 'Candidate time', 'وقت الظهور المقترح')} ·{' '}
            {at(bill?.MasarCandidateAt)}
          </div>
          <Button disabled={busy} onClick={() => void lookup()}>
            {tr('Lookup', '立即查询', 'Check now', 'استعلم الآن')}
          </Button>
        </>
      }
    />
  )
}

export function MasarInbox({ open }: { open: (id: number) => void }) {
  const [rows, setRows] = useState<Row[]>([])
  const { tr } = useSeaText()
  useEffect(() => {
    const controller = new AbortController()
    async function refresh() {
      try {
        const data = await loadMasarNotices(controller.signal)
        if (Array.isArray(data) && !controller.signal.aborted) setRows(data)
      } catch {
        /* Unread notices remain on the server until acknowledged. */
      }
    }
    void refresh()
    const timer = setInterval(() => void refresh(), 60000)
    return () => {
      clearInterval(timer)
      controller.abort()
    }
  }, [])
  const row = rows[0]
  if (!row) return null
  async function read() {
    try {
      setRows(await post<Row[]>('masar-notices/' + row.Id, {}))
    } catch (e) {
      message.error(e instanceof Error ? e.message : String(e))
    }
  }
  return (
    <Alert
      type="info"
      title={
        <Space wrap>
          <Button type="link" onClick={() => open(Number(row.OrderId))}>
            {row.OrderNo}
          </Button>
          <bdi>{row.WaybillNo}</bdi> MASAR <Result code={row.ResultCode} />
          {row.SeenAt && (
            <span>
              {at(row.SeenAt)} · {tr('Deadline', '截止', 'Due', 'الموعد النهائي')}{' '}
              {at(row.DeadlineAt)}
            </span>
          )}
          <Button size="small" onClick={() => void read()}>
            {tr('Read', '标为已读', 'Mark read', 'تحديد كمقروء')}
          </Button>
        </Space>
      }
    />
  )
}
