import { masarLabels as labels } from '@shared/components/masarLabels'
import { Alert, Button, Space, message } from 'antd'
import { useState } from 'react'
import { loadSeaOrder } from '@/api/Order/SeaOrder'
import { formatInstant } from '@shared/timeZone'
import { newRequestId, post, type Detail, type Row } from './model'
import useSeaText from './useSeaText'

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
