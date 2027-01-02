import { useQueryButtonProps } from '@shared/components/QueryButton'
import { useEffect, useState } from 'react'
import {
  Alert,
  Button,
  Card,
  Drawer,
  Input,
  Popconfirm,
  Select,
  Space,
  Spin,
  Tabs,
  message
} from 'antd'
import { settlement } from '@/api/Common/Settlement'
import type { Config, Rule, Side } from '@/types/Common/Settlement'
import { bases, tr } from '@/i18n/settlement'

export default function Settings({ side, close }: { side: Side; close: () => void }) {
  const queryButton = useQueryButtonProps()
  const [data, setData] = useState<Config>()
  const [busy, setBusy] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [keyword, setKeyword] = useState('')
  const [changes, setChanges] = useState<Record<number, Rule>>({})
  useEffect(() => {
    const ac = new AbortController()
    settlement<Config>(side, 'configure', 'config', {}, ac.signal)
      .then((result) => {
        if (!ac.signal.aborted) setData(result)
      })
      .catch((e) => {
        if (!ac.signal.aborted)
          setLoadError(e instanceof Error && e.message ? e.message : tr('操作失败'))
      })
    return () => ac.abort()
  }, [side, attempt])
  async function update(action: string, params: object, id?: number) {
    setBusy(true)
    try {
      await settlement(side, 'configure', action, params)
      const latest = await settlement<Config>(side, 'configure', 'config')
      setData(latest)
      if (id) {
        const next = { ...changes }
        delete next[id]
        setChanges(next)
      }
      message.success(tr('已保存'))
    } catch (e) {
      message.error(e instanceof Error ? e.message : tr('操作失败'))
    } finally {
      setBusy(false)
    }
  }
  const ruleList = data?.rules
    .filter((r) => (r.ServiceName + r.FeeName).includes(keyword))
    .map((raw) => {
      const r = changes[raw.Id] ?? raw
      return (
        <Card size="small" key={r.Id} title={r.ServiceName + ' · ' + r.FeeName + ' #' + r.Id}>
          <Space wrap>
            <Select
              style={{ minWidth: 130 }}
              value={r.Basis}
              options={Object.keys(bases)
                .slice(0, 9)
                .map((value) => ({ value, label: tr(bases[value]) }))}
              onChange={(Basis) => setChanges({ ...changes, [r.Id]: { ...r, Basis } })}
            />
            {side === 'AP' && !['off', 'pickup', 'delivery', 'return'].includes(r.Basis) && (
              <Select
                style={{ minWidth: 160 }}
                placeholder={tr('供应商')}
                value={r.SupplierId}
                options={data.suppliers.map((s) => ({ value: s.Id, label: s.DisplayName }))}
                onChange={(SupplierId) => setChanges({ ...changes, [r.Id]: { ...r, SupplierId } })}
              />
            )}
            <Button
              disabled={busy || !changes[r.Id]}
              onClick={() =>
                void update(
                  'rule',
                  { id: r.Id, basis: r.Basis, supplierId: r.SupplierId, revision: r.Revision },
                  r.Id
                )
              }
            >
              {tr('保存')}
            </Button>
          </Space>
        </Card>
      )
    })
  const quotes = data?.quotes
    .filter((q) => (q.BjCode + q.BjName + q.Party).includes(keyword))
    .map((q) => (
      <Card key={q.Id} size="small" title={q.BjCode + ' · ' + q.BjName}>
        <p>
          {q.Party} · {q.Currency} · {q.SettType} · {q.BegDate.slice(0, 10)} —{' '}
          {q.EndDate.slice(0, 10)}
        </p>
        {!q.Items.length && <p>{tr('暂无报价明细')}</p>}
        {q.Items.map((i) => (
          <p key={i.Id}>
            {i.FeeName} · {i.Currency} / {i.Unit} · {tr(i.WithTax ? '含税' : '未税')} {i.TaxRate} ·{' '}
            {i.PriceMode === 1
              ? tr('实报')
              : i.PriceMode === 2
                ? i.Price
                : i.PriceMode === 3
                  ? i.Tiers.map((t) => t.BegQty + '–' + t.EndQty + ' × ' + t.Price).join(' / ')
                  : i.Routes.map((r) => [r.RouteName, r.StationName, r.Price].join(' ')).join(
                      ' / '
                    )}
          </p>
        ))}
        <Space>
          {tr(q.Active ? '启用中' : '未生效')}
          <Popconfirm
            title={tr(q.Active ? '停用' : '审核生效') + ' ' + q.BjCode + '?'}
            onConfirm={() =>
              void update(q.Active ? 'disable' : 'activate', {
                id: q.Id,
                version: q.VersionCode,
                revision: q.Revision
              })
            }
          >
            <Button disabled={busy || (!q.Active && !q.Items.length)}>
              {tr(q.Active ? '停用' : '审核生效')}
            </Button>
          </Popconfirm>
        </Space>
      </Card>
    ))
  return (
    <Drawer
      open
      size={750}
      title={tr('计费设置')}
      onClose={() => {
        if (!busy && (!Object.keys(changes).length || window.confirm(tr('放弃未保存的修改'))))
          close()
      }}
    >
      {loadError ? (
        <Alert
          type="error"
          showIcon
          title={loadError}
          action={
            <Button
              onClick={() => {
                setLoadError('')
                setAttempt((value) => value + 1)
              }}
            >
              {tr('重新加载')}
            </Button>
          }
        />
      ) : (
        <Spin spinning={busy || !data}>
          <Input.Search
            enterButton={<Button {...queryButton} />}
            allowClear
            placeholder={tr('搜索')}
            onSearch={setKeyword}
          />
          <Tabs
            items={[
              {
                key: 'rule',
                label: tr('计费规则'),
                children: ruleList?.length ? ruleList : tr('无数据')
              },
              {
                key: 'quotes',
                label: tr('报价审核'),
                children: quotes?.length ? quotes : tr('无数据')
              }
            ]}
          />
        </Spin>
      )}
    </Drawer>
  )
}
