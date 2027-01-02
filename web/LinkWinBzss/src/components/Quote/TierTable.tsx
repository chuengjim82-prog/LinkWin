import { useRef, useState } from 'react'
import { Button, Form, Input, InputNumber } from 'antd'
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons'
import useMediaQuery from '@shared/components/useMediaQuery'
import useLanguage from '@shared/i18n/useLanguage'
import useQuoteText from '@/i18n/useQuoteText'
import { invalidRange, type Draft } from './tierRange'
import styles from './TierTable.module.css'

const fields = ['begQty', 'endQty', 'price', 'remark'] as const

export default function TierTable() {
  const text = useQuoteText()
  const { ui } = useLanguage()
  return (
    <div className={styles.wrapper}>
      <small>{text('TierHint')}</small>
      <Form.Item
        name="tiers"
        noStyle
        validateTrigger="onSubmit"
        rules={[
          {
            validator: (_: unknown, rows: Draft[] = []) => {
              if (!rows.length || rows.some(invalidRange))
                return Promise.reject(new Error(text('InvalidTier')))
              if (rows.some((row) => row.price == null))
                return Promise.reject(new Error(ui('Form.Fill', { name: text('UnitPrice') })))
              return Promise.resolve()
            }
          }
        ]}
      >
        <Rows />
      </Form.Item>
    </div>
  )
}

function Rows({
  value: rows = [],
  onChange
}: {
  value?: Draft[]
  onChange?: (rows: Draft[]) => void
}) {
  const text = useQuoteText()
  const { ui } = useLanguage()
  const mobile = useMediaQuery('(max-width: 767px)')
  const { status, errors } = Form.Item.useStatus()
  const [editing, setEditing] = useState<{ index: number; original: Draft } | undefined>(() =>
    mobile && rows.length === 1 ? { index: 0, original: rows[0] } : undefined
  )
  const [checked, setChecked] = useState(false)
  const container = useRef<HTMLDivElement>(null)
  const labels = {
    begQty: text('From'),
    endQty: text('To'),
    price: text('UnitPrice'),
    remark: text('Remark')
  }
  function change(index: number, row: Draft) {
    onChange?.(rows.map((item, i) => (i === index ? row : item)))
  }
  function expand(index: number, original: Draft) {
    setChecked(false)
    setEditing({ index, original })
    requestAnimationFrame(() =>
      container.current?.querySelector<HTMLElement>('section')?.scrollIntoView({ block: 'nearest' })
    )
  }
  function add() {
    const end = rows.at(-1)?.endQty
    const row = { begQty: end == null ? 1 : end + 1 }
    onChange?.([...rows, row])
    if (mobile) expand(rows.length, row)
    else
      requestAnimationFrame(() =>
        container.current?.querySelector<HTMLInputElement>('tbody:last-child input')?.focus()
      )
  }
  return (
    <>
      <div className={styles.scroll} ref={container}>
        <table>
          {!mobile && (
            <thead>
              <tr>
                <th>{text('TierIndex')}</th>
                {fields.map((f) => (
                  <th key={f}>{labels[f]}</th>
                ))}
                <th>{ui('Button.Actions')}</th>
              </tr>
            </thead>
          )}
          {rows.map((row, index) => {
            const open = editing?.index === index
            const showErrors = status === 'error' || (open && checked)
            const invalid = invalidRange(row, index, rows)
            const rangeError = invalid && (showErrors || (row.begQty != null && row.endQty != null))
            const priceError = showErrors && row.price == null
            function input(field: (typeof fields)[number]) {
              const label = labels[field]
              if (field === 'remark')
                return (
                  <Input
                    aria-label={label}
                    maxLength={255}
                    value={row.remark ?? ''}
                    onChange={(e) => change(index, { ...row, remark: e.target.value })}
                  />
                )
              const price = field === 'price'
              return (
                <InputNumber
                  aria-label={label}
                  controls={false}
                  value={row[field] ?? null}
                  status={(price ? priceError : rangeError) ? 'error' : undefined}
                  min={price ? undefined : 0}
                  max={price ? undefined : 2147483647}
                  inputMode={price ? 'decimal' : 'numeric'}
                  precision={price ? 3 : 0}
                  onChange={(v) => change(index, { ...row, [field]: v ?? undefined })}
                  onPressEnter={(event) => {
                    event.preventDefault()
                    const inputs = Array.from(container.current?.querySelectorAll('input') ?? [])
                    if (event.target instanceof HTMLInputElement)
                      inputs[inputs.indexOf(event.target) + 1]?.focus()
                  }}
                />
              )
            }
            return (
              <tbody key={index} className={open ? styles.active : undefined}>
                <tr>
                  <td>{index + 1}</td>
                  {mobile ? (
                    <td>
                      <strong>
                        {row.begQty ?? '—'} – {row.endQty ?? '—'}
                      </strong>
                      <div>
                        {labels.price} · {row.price ?? '—'}
                      </div>
                      {row.remark}
                    </td>
                  ) : (
                    fields.map((f) => <td key={f}>{open ? (row[f] ?? '—') : input(f)}</td>)
                  )}
                  <td>
                    <Button
                      type="text"
                      icon={<EditOutlined />}
                      aria-label={text('EditTier')}
                      disabled={editing ? true : undefined}
                      onClick={() => expand(index, row)}
                    />
                    <Button
                      type="text"
                      danger
                      icon={<DeleteOutlined />}
                      aria-label={text('RemoveTier')}
                      disabled={editing ? true : undefined}
                      onClick={() => onChange?.(rows.filter((_, i) => i !== index))}
                    />
                  </td>
                </tr>
                {open && (
                  <tr>
                    <td colSpan={mobile ? 3 : 6}>
                      <section className={styles.panel}>
                        {fields.map((f) => (
                          <label key={f}>
                            {labels[f]}
                            {input(f)}
                          </label>
                        ))}
                        <footer>
                          <Button
                            onClick={() => {
                              change(index, editing.original)
                              setEditing(undefined)
                            }}
                          >
                            {ui('Button.Cancel')}
                          </Button>
                          <Button
                            type="primary"
                            onClick={() => {
                              if (invalid || row.price == null) setChecked(true)
                              else setEditing(undefined)
                            }}
                          >
                            {ui('Button.Confirm')}
                          </Button>
                        </footer>
                      </section>
                    </td>
                  </tr>
                )}
                {(rangeError || priceError) && (
                  <tr>
                    <td colSpan={mobile ? 3 : 6} className={styles.error}>
                      {rangeError ? text('InvalidTier') : ui('Form.Fill', { name: labels.price })}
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
        disabled={editing ? true : undefined}
        icon={<PlusOutlined />}
        onClick={add}
      >
        {text('AddTier')}
      </Button>
    </>
  )
}
