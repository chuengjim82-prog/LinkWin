import { useEffect, useState } from 'react'
import {
  Alert,
  Button,
  Card,
  Drawer,
  Input,
  InputNumber,
  Popconfirm,
  Select,
  Space,
  Spin,
  Tag,
  message
} from 'antd'
import { Link } from 'react-router-dom'
import { settlement } from '@/api/Common/Settlement'
import type { Detail, Extra, InputData, Line, OrderRow, Side } from '@/types/Common/Settlement'
import { bases, operations, statuses, tr } from '@/i18n/settlement'
import { settlementMode } from './access'

type Props = { side: Side; row: OrderRow; rights: string[]; close: (changed: boolean) => void }
function total(lines: Line[], field: 'amount' | 'paid') {
  return lines.reduce((sum, l) => sum + Math.round(l[field] * 100), 0) / 100
}
export default function Editor({ side, row, rights, close }: Props) {
  const [data, setData] = useState<Detail>()
  const [input, setInput] = useState<InputData>()
  const [busy, setBusy] = useState(false)
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [modified, setModified] = useState(false)
  useEffect(() => {
    const ac = new AbortController()
    settlement<Detail>(side, 'view', 'detail', { orderId: row.id }, ac.signal)
      .then((d) => {
        setData(d)
        setInput(d.input)
      })
      .catch((e) => {
        if (!ac.signal.aborted) setError(e instanceof Error ? e.message : tr('操作失败'))
      })
    return () => ac.abort()
  }, [side, row.id])
  const dirty = input !== data?.input
  function change(p: Partial<InputData>) {
    if (input) {
      setInput({ ...input, ...p })
      setModified(true)
    }
  }
  function extraAt(i: number, delta: Partial<Extra>) {
    change({ extras: input?.extras.map((x, n) => (i === n ? { ...x, ...delta } : x)) })
  }
  async function act(action: string) {
    if (!data || busy) return
    setBusy(true)
    setError('')
    try {
      const result = await settlement<Detail>(
        side,
        ['approve', 'reject', 'reopen'].includes(action) ? 'approve' : 'edit',
        action,
        { orderId: row.id, revision: data.revision, version: data.version, input, reason }
      )
      if (action === 'preview') {
        setData(result)
        setInput(result.input)
      } else {
        message.success(tr('已保存'))
        close(true)
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : tr('操作失败'))
    } finally {
      setBusy(false)
    }
  }
  const mode = settlementMode(data?.status, rights)
  const edit = data && mode === 'edit'
  const review = mode === 'review'
  const party = (id: number) =>
    side === 'AR'
      ? row.customer
      : (data?.suppliers.find((s) => s.Id === id)?.DisplayName ?? '#' + id)
  const groups = new Map<string, Line[]>()
  for (const l of data?.current.lines ?? []) {
    const k = l.partyId + '-' + l.currency
    groups.set(k, [...(groups.get(k) ?? []), l])
  }
  function line(l: Line) {
    const old = data?.stored?.lines.find((x) => x.key === l.key)
    const adjustment = input?.changes[l.key]
    return (
      <Card size="small" key={l.key}>
        <Space wrap>
          <strong>{l.fee}</strong>
          {l.subject}
          <Tag>{tr(bases[l.basis] ?? l.basis)}</Tag>
          {l.code}
          {l.costId ? ' #' + l.costId : ''}
        </Space>
        <p>
          {l.qty} {l.item?.unit} × {l.price} · {tr('报价金额')} {l.calculated.toFixed(2)} ·{' '}
          <b>
            {tr('确认金额')} {l.amount.toFixed(2)}
          </b>{' '}
          {l.amount !== l.calculated && (
            <Tag color="warning">
              {tr('费用差异')} {(l.amount - l.calculated).toFixed(2)}
            </Tag>
          )}
          {l.item && (
            <Tag>
              {tr(l.item.withTax ? '含税' : '未税')} {l.item.taxRate}
            </Tag>
          )}
          {side === 'AP' && (
            <>
              {' '}
              · {tr('已付')} {l.paid.toFixed(2)}
            </>
          )}
        </p>
        {old && old.amount !== l.amount && (
          <Tag color="warning">
            {tr('上次保存')} {old.amount.toFixed(2)} → {l.amount.toFixed(2)}
          </Tag>
        )}
        {l.item?.priceMode === 4 && (
          <Select
            style={{ width: '100%' }}
            disabled={!edit}
            placeholder={tr('选择路线')}
            value={input?.routes[l.key] ?? l.rateId ?? undefined}
            options={l.item.routes.map((r) => ({
              value: r.id,
              label: [r.routeName, r.stationName, r.price].join(' ')
            }))}
            onChange={(v) => change({ routes: { ...input?.routes, [l.key]: v } })}
          />
        )}
        {edit && input && l.basis !== 'manual' ? (
          <Space wrap>
            <InputNumber
              aria-label={tr('确认金额')}
              precision={2}
              value={adjustment?.amount ?? l.amount}
              onChange={(value) => {
                if (value !== null)
                  change({
                    changes: {
                      ...input.changes,
                      [l.key]: { amount: value, reason: adjustment?.reason ?? '' }
                    }
                  })
              }}
            />
            {adjustment && (
              <Input
                placeholder={tr('调整原因')}
                value={adjustment.reason}
                maxLength={500}
                onChange={(e) =>
                  change({
                    changes: {
                      ...input.changes,
                      [l.key]: { ...adjustment, reason: e.target.value }
                    }
                  })
                }
              />
            )}
          </Space>
        ) : (
          l.reason
        )}
      </Card>
    )
  }
  return (
    <Drawer
      open
      title={row.number + ' · ' + row.customer}
      size={940}
      onClose={() => {
        if (!busy && (!modified || window.confirm(tr('放弃未保存的修改')))) close(false)
      }}
      footer={
        <>
          {error && <Alert type="error" title={error} />}
          <Space wrap>
            {edit && (
              <>
                <Button disabled={busy} onClick={() => void act('preview')}>
                  {tr('重新计算')}
                </Button>
                <Button disabled={busy || dirty} onClick={() => void act('save')}>
                  {tr('保存')}
                </Button>
                <Popconfirm title={tr('请核对后提交')} onConfirm={() => void act('submit')}>
                  <Button type="primary" disabled={busy || dirty || !!data?.current.issues.length}>
                    {tr('提交审批')}
                  </Button>
                </Popconfirm>
              </>
            )}
            {data?.status === 2 && rights.includes('edit') && (
              <Button disabled={busy} onClick={() => void act('withdraw')}>
                {tr('撤回')}
              </Button>
            )}
            {data?.status === 3 && rights.includes('approve') && (
              <>
                <Input
                  value={reason}
                  maxLength={500}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder={tr('反确认原因')}
                />
                <Popconfirm title={tr('反确认') + '?'} onConfirm={() => void act('reopen')}>
                  <Button disabled={busy || !reason.trim()}>{tr('反确认')}</Button>
                </Popconfirm>
              </>
            )}
            {review && (
              <>
                <Input
                  value={reason}
                  maxLength={500}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder={tr('退回原因')}
                />
                <Button disabled={busy || !reason.trim()} onClick={() => void act('reject')}>
                  {tr('退回')}
                </Button>
                <Popconfirm title={tr('审批通过') + '?'} onConfirm={() => void act('approve')}>
                  <Button type="primary" disabled={busy}>
                    {tr('审批通过')}
                  </Button>
                </Popconfirm>
              </>
            )}
          </Space>
        </>
      }
    >
      <Spin spinning={busy || (!data && !error)}>
        {data && input && (
          <Space orientation="vertical" style={{ width: '100%' }} size="middle">
            <Space wrap>
              <Tag>{tr(statuses[data.status])}</Tag>
              {row.product} · {row.bill} · {tr('计价日期')} {data.priceDate}{' '}
              <Link to={'/order/sea-order?view=' + row.id} target="_blank" rel="noopener">
                {tr('查看订单')}
              </Link>
            </Space>
            {edit &&
              [...new Set(data.quotes.map((q) => q.partyId))].map((id) => (
                <div key={id}>
                  {party(id)} · {tr('报价')}
                  <Select
                    style={{ width: '100%' }}
                    value={
                      input.quotes[id] ??
                      data.current.lines.find((l) => l.partyId === id && l.quoteId)?.quoteId ??
                      0
                    }
                    options={[
                      { value: 0, label: tr('自动匹配') },
                      ...data.quotes
                        .filter((q) => q.partyId === id)
                        .map((q) => ({
                          value: q.id,
                          label: [q.code, q.name, q.sett, q.currency].join(' · ')
                        }))
                    ]}
                    onChange={(v) => change({ quotes: { ...input.quotes, [id]: v } })}
                  />
                </div>
              ))}
            {data.current.issues.map((issue) => (
              <Alert type="warning" key={issue} title={issue} />
            ))}
            {dirty && <Alert type="info" title={tr('请重新计算')} />}
            {[...groups].map(([key, lines]) => {
              const amount = total(lines, 'amount'),
                paid = total(lines, 'paid')
              return (
                <section key={key}>
                  <h3>
                    {party(lines[0].partyId)} · {lines[0].currency}
                  </h3>
                  {lines.map(line)}
                  <p>
                    <b>
                      {tr('合计')} {amount.toFixed(2)}
                    </b>
                    {side === 'AP' && (
                      <>
                        {' '}
                        · {tr('已付')} {paid.toFixed(2)} · {tr('剩余待付')}{' '}
                        {(amount - paid).toFixed(2)}
                      </>
                    )}
                  </p>
                </section>
              )
            })}
            {edit && (
              <>
                {input.extras.map((e, i) => (
                  <Space wrap key={i}>
                    <Select
                      placeholder={tr('费用项目')}
                      style={{ width: 150 }}
                      value={e.feeId || undefined}
                      options={data.fees.map((f) => ({ value: f.Id, label: f.DisplayName }))}
                      onChange={(feeId) => extraAt(i, { feeId })}
                    />
                    {side === 'AP' && (
                      <Select
                        placeholder={tr('供应商')}
                        style={{ width: 150 }}
                        value={e.partyId || undefined}
                        options={data.suppliers.map((f) => ({ value: f.Id, label: f.DisplayName }))}
                        onChange={(partyId) => extraAt(i, { partyId })}
                      />
                    )}
                    <Input
                      style={{ width: 80 }}
                      maxLength={3}
                      placeholder={tr('币种')}
                      value={e.currency}
                      onChange={(ev) => extraAt(i, { currency: ev.target.value.toUpperCase() })}
                    />
                    <InputNumber
                      precision={2}
                      value={e.amount}
                      onChange={(amount) => extraAt(i, { amount: amount ?? 0 })}
                    />
                    <Input
                      maxLength={500}
                      placeholder={tr('调整原因')}
                      value={e.reason}
                      onChange={(ev) => extraAt(i, { reason: ev.target.value })}
                    />
                    <Button
                      onClick={() => change({ extras: input.extras.filter((_, n) => n !== i) })}
                    >
                      {tr('移除')}
                    </Button>
                  </Space>
                ))}
                <Space wrap>
                  <Button
                    onClick={() =>
                      change({
                        extras: [
                          ...input.extras,
                          {
                            feeId: 0,
                            partyId: side === 'AR' ? data.customerId : 0,
                            currency: '',
                            amount: 0,
                            reason: ''
                          }
                        ]
                      })
                    }
                  >
                    {tr('新增费用')}
                  </Button>
                  {Object.keys(input.changes).length > 0 && (
                    <Button onClick={() => change({ changes: {} })}>{tr('清除调整')}</Button>
                  )}
                </Space>
              </>
            )}
            {data.profit.map((p) => (
              <Alert
                key={p.Currency}
                type="info"
                title={
                  tr('毛利') +
                  ' · ' +
                  p.Currency +
                  ' ' +
                  p.Revenue +
                  ' − ' +
                  p.Cost +
                  ' = ' +
                  (p.Revenue - p.Cost).toFixed(2)
                }
              />
            ))}
            <strong>{tr('操作记录')}</strong>
            {data.history.map((h, i) => (
              <div key={i}>
                {tr(operations[h.action])} · {h.by} · {new Date(h.time).toLocaleString()} {h.reason}
              </div>
            ))}
          </Space>
        )}
      </Spin>
    </Drawer>
  )
}
