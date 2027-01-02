import { useContext, useEffect, useRef, useState } from 'react'
import { Alert, Button, Form, Input, InputNumber, Select, Spin } from 'antd'
import { EditOutlined, DeleteOutlined, PlusOutlined } from '@ant-design/icons'
import useLanguage from '@shared/i18n/useLanguage'
import useMediaQuery from '@shared/components/useMediaQuery'
import useQuoteText from '@/i18n/useQuoteText'
import { loadRouteOptions, type RouteOption } from '@/api/Common/BjRoute'
import type { BjItem4Dlv } from '@/types/Common/BjItem'
import type { DeliveryOption } from '@/types/Base/DlvStation'
import { QuoteItemApi } from './QuoteItemApi'
import styles from './TierTable.module.css'

type Draft = Partial<BjItem4Dlv>
type Model = {
  options: RouteOption[]
  compact: boolean
  error: (row: Draft, rows: Draft[]) => string
  value?: Draft[]
  onChange?: (rows: Draft[]) => void
}

export default function RouteTable({ compact = false }: { compact?: boolean }) {
  const { ui } = useLanguage()
  const text = useQuoteText()
  const path = useContext(QuoteItemApi)
  const [options, setOptions] = useState<RouteOption[]>()
  const [failed, setFailed] = useState(false)
  const [attempt, retry] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    loadRouteOptions(path, signal).then(
      (list) => {
        if (!signal.aborted) setOptions(list)
      },
      () => {
        if (!signal.aborted) setFailed(true)
      }
    )
    return () => controller.abort()
  }, [path, attempt])
  function error(row: Draft, rows: Draft[]) {
    const option = options?.find((o) => o.route.id === row.dlvRouteId)
    if (
      !option ||
      (row.cityStationId && !option.stations.some((s) => s.id === row.cityStationId)) ||
      row.price == null
    )
      return text('InvalidRoute')
    return rows.some(
      (other) =>
        other !== row &&
        other.dlvRouteId === row.dlvRouteId &&
        other.cityStationId === row.cityStationId
    )
      ? text('DuplicateRoute')
      : ''
  }
  return (
    <div className={compact ? styles.compact : styles.wrapper}>
      <small>{text('RouteHint')}</small>
      {failed && (
        <Alert
          type="error"
          title={text('ReferencesFailed')}
          action={
            <Button
              onClick={() => {
                setFailed(false)
                retry(attempt + 1)
              }}
            >
              {ui('Button.TryAgain')}
            </Button>
          }
        />
      )}
      {!failed && !options && <Spin />}
      <Form.Item
        noStyle
        name="routes"
        validateTrigger="onSubmit"
        rules={[
          {
            validator: (_: unknown, rows: Draft[] = []) => {
              const issue = !options
                ? text('ReferencesFailed')
                : !rows.length
                  ? text('InvalidRoute')
                  : rows.map((row) => error(row, rows)).find(Boolean)
              return issue ? Promise.reject(new Error(issue)) : Promise.resolve()
            }
          }
        ]}
      >
        <RouteRows options={options ?? []} compact={compact} error={error} />
      </Form.Item>
    </div>
  )
}

function RouteRows({ options, compact, error, value: rows = [], onChange }: Model) {
  const text = useQuoteText()
  const { ui, base } = useLanguage()
  const mobile = useMediaQuery('(max-width: 767px)')
  const cards = compact || mobile
  const { errors } = Form.Item.useStatus()
  const [edit, setEdit] = useState<{ index: number; original: Draft; added?: boolean } | undefined>(
    () => (cards && rows.length === 1 ? { index: 0, original: rows[0] } : undefined)
  )
  const [issue, setIssue] = useState('')
  const list = useRef<HTMLDivElement>(null)
  function expand(index: number, original: Draft, added = false) {
    setIssue('')
    setEdit({ index, original, added })
    requestAnimationFrame(() =>
      list.current?.querySelector('section')?.scrollIntoView({ block: 'nearest' })
    )
  }
  function label(o: DeliveryOption) {
    const city = o.cityNames?.[base] || o.cityNames?.zh
    return [o.code || city, o.names?.[base] || o.names?.zh || o.displayName]
      .filter(Boolean)
      .join(' · ')
  }
  const routes = options.map((o) => ({ label: label(o.route), value: o.route.id }))
  const labels = [text('Route'), text('Station'), text('UnitPrice'), text('Remark')]
  return (
    <>
      <div className={styles.scroll} ref={list}>
        <table className={styles.routes}>
          {!cards && (
            <thead>
              <tr>
                <th>{text('TierIndex')}</th>
                {labels.map((l) => (
                  <th key={l}>{l}</th>
                ))}
                <th>{ui('Button.Actions')}</th>
              </tr>
            </thead>
          )}
          {rows.map((row, index) => {
            const open = index === edit?.index
            const current = options.find((o) => o.route.id === row.dlvRouteId)
            const stations = current?.stations.map((o) => ({ value: o.id, label: label(o) })) ?? []
            const summary = [
              current ? label(current.route) : row.dlvRouteId ? '#' + row.dlvRouteId : '—',
              row.cityStationId
                ? (stations.find((s) => s.value === row.cityStationId)?.label ??
                  '#' + row.cityStationId)
                : text('WholeRoute'),
              row.price ?? '—',
              row.remark
            ]
            function update(patch: Draft) {
              setIssue('')
              onChange?.(rows.map((v, i) => (i === index ? { ...row, ...patch } : v)))
            }
            const fields = [
              <Select
                key="route"
                aria-label={labels[0]}
                placeholder={labels[0]}
                showSearch={{ optionFilterProp: 'label' }}
                options={routes}
                value={row.dlvRouteId}
                onChange={(id: number) => update({ dlvRouteId: id, cityStationId: 0 })}
              />,
              <Select
                key="stop"
                aria-label={labels[1]}
                disabled={!current ? true : undefined}
                showSearch={{ optionFilterProp: 'label' }}
                options={[{ value: 0, label: text('WholeRoute') }, ...stations]}
                value={row.cityStationId ?? 0}
                onChange={(id: number) => update({ cityStationId: id })}
              />,
              <InputNumber
                key="price"
                aria-label={labels[2]}
                precision={3}
                controls={false}
                inputMode="decimal"
                value={row.price ?? null}
                onChange={(v) => update({ price: v ?? undefined })}
              />,
              <Input
                key="remark"
                aria-label={labels[3]}
                maxLength={255}
                value={row.remark ?? ''}
                onChange={(e) => update({ remark: e.target.value })}
              />
            ]
            function remove() {
              onChange?.(rows.filter((_, i) => i !== index))
            }
            return (
              <tbody key={index} className={open ? styles.active : undefined}>
                <tr>
                  <td>{index + 1}</td>
                  {cards ? (
                    <td>
                      <strong>{summary[0]}</strong>
                      <div>
                        {summary[1]} · {summary[2]}
                      </div>
                      {row.remark}
                    </td>
                  ) : (
                    fields.map((field, i) => <td key={field.key}>{open ? summary[i] : field}</td>)
                  )}
                  <td>
                    <Button
                      type="text"
                      aria-label={text('EditRoute')}
                      icon={<EditOutlined />}
                      disabled={edit ? true : undefined}
                      onClick={() => expand(index, row)}
                    />
                    <Button
                      type="text"
                      danger
                      aria-label={text('RemoveRoute')}
                      icon={<DeleteOutlined />}
                      disabled={edit ? true : undefined}
                      onClick={remove}
                    />
                  </td>
                </tr>
                {open && (
                  <tr>
                    <td colSpan={cards ? 3 : 6}>
                      <section className={styles.panel} data-compact={cards}>
                        {fields.map((field, i) => (
                          <label key={field.key}>
                            {labels[i]}
                            {field}
                          </label>
                        ))}
                        {issue && <span className={styles.error}>{issue}</span>}
                        <footer>
                          <Button
                            onClick={() => {
                              if (edit.added) remove()
                              else onChange?.(rows.map((v, i) => (index === i ? edit.original : v)))
                              setEdit(undefined)
                            }}
                          >
                            {ui('Button.Cancel')}
                          </Button>
                          <Button
                            type="primary"
                            onClick={() => {
                              const message = error(row, rows)
                              if (message) setIssue(message)
                              else setEdit(undefined)
                            }}
                          >
                            {ui('Button.Confirm')}
                          </Button>
                        </footer>
                      </section>
                    </td>
                  </tr>
                )}
              </tbody>
            )
          })}
        </table>
      </div>
      <Form.ErrorList errors={errors} />
      <Button
        block
        type="dashed"
        disabled={edit || !options.length ? true : undefined}
        icon={<PlusOutlined />}
        onClick={() => {
          const row = { cityStationId: 0 }
          onChange?.([...rows, row])
          if (cards) expand(rows.length, row, true)
          else
            requestAnimationFrame(() =>
              list.current?.querySelector('tbody:last-child')?.scrollIntoView({ block: 'nearest' })
            )
        }}
      >
        {text('AddRoute')}
      </Button>
    </>
  )
}
