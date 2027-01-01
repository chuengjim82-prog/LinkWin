import useLanguage from '@shared/i18n/useLanguage'
import EditorDrawer from '@shared/components/EditorDrawer'
import { useState, type ReactNode } from 'react'
import { Button, ConfigProvider, Checkbox, Input, Spin, Select, Tag } from 'antd'
import { SearchOutlined } from '@ant-design/icons'
import type { ServiceItem } from '@/types/Base/ServiceCatalog'
import type { Choice } from '@/types/Finis/FeeItemX'

import useFeeName from '@/components/useFeeName'
import local from './FeePicker.module.css'

type Props = {
  beforeCancel?: ReactNode
  compact?: boolean
  options: (Choice & { scopeLabel?: string; serviceLabel?: string })[] | undefined
  confirmText?: string
  emptyText?: string
  baseId: number
  services?: ServiceItem[]
  onServiceChange?: (id: number) => void
  title: string
  children?: ReactNode
  confirmDisabled?: boolean
  loadError: ReactNode
  saving: boolean
  error: string
  onConfirm: () => void
  onClose: () => void
  selected: number[]
  onChange: (ids: number[]) => void
}

export default function FeePicker({
  beforeCancel,
  compact = false,
  options,
  selected,
  onChange,
  baseId,
  services = [],
  title,
  children,
  confirmDisabled,
  confirmText,
  emptyText,
  onServiceChange,
  loadError,
  saving,
  error,
  onConfirm,
  onClose
}: Props) {
  const { ui } = useLanguage()
  const [keyword, setKeyword] = useState('')
  const { feeName, feeOption } = useFeeName()
  const query = keyword.trim().toLowerCase()
  const visible = (options ?? []).filter((fee) =>
    [
      fee.id,
      feeOption(fee).searchText,
      fee.feeUnitDisplayName,
      ...Object.values(fee.feeUnitNames ?? {})
    ]
      .join(' ')
      .toLowerCase()
      .includes(query)
  )
  const checked = new Set(selected)
  const count = visible.filter((x) => checked.has(x.id)).length
  function toggle(ids: number[], include: boolean) {
    const next = new Set(selected)
    for (const id of ids) {
      if (include) next.add(id)
      else next.delete(id)
    }
    onChange([...next])
  }
  return (
    <EditorDrawer
      mobileDrawer
      width={640}
      title={title}
      onCancel={onClose}
      saving={saving}
      error={error}
      beforeCancel={beforeCancel}
      footerStart={
        options?.length ? (
          <div className={local.tools}>
            <Checkbox
              disabled={saving || !visible.length}
              checked={count > 0 && count === visible.length}
              indeterminate={count > 0 && count < visible.length}
              onChange={(e) =>
                toggle(
                  visible.map((x) => x.id),
                  e.target.checked
                )
              }
            >
              {ui('Fee.AllResults')}
            </Checkbox>
            <span aria-live="polite">{ui('Fee.Selected', { count: selected.length })}</span>
            <Button
              type="link"
              size="small"
              disabled={saving || !selected.length}
              onClick={() => onChange([])}
            >
              {ui('Button.Clear')}
            </Button>
          </div>
        ) : null
      }
      submit={
        <Button
          type="primary"
          loading={saving}
          disabled={confirmDisabled || !selected.length || !options?.length}
          onClick={onConfirm}
        >
          {confirmText ?? ui('Button.ConfirmAction')}
        </Button>
      }
    >
      <ConfigProvider componentDisabled={saving}>
        <div className={local.add}>
          {children}
          {onServiceChange && (
            <Select<number>
              className={local.service}
              aria-label={ui('Fee.Service')}
              prefix={ui('Fee.Service')}
              value={baseId}
              loading={!options && !loadError}
              disabled={saving || !options}
              showSearch={{ optionFilterProp: 'searchText' }}
              options={[
                { value: 0, label: ui('Fee.None'), searchText: ui('Fee.None') },
                ...services
                  .filter((x) => x.isActived !== false)
                  .map((x) => ({
                    value: x.id,
                    label: x.displayName || x.code,
                    searchText: [x.displayName, x.code, ...Object.values(x.names ?? {})].join(' ')
                  }))
              ]}
              onChange={(id) => {
                setKeyword('')
                onServiceChange(id)
              }}
            />
          )}
          {loadError ||
            (!options ? (
              <Spin size="small" />
            ) : !options.length ? (
              <span className={local.note}>{emptyText ?? ui('Fee.Empty')}</span>
            ) : (
              <div key={baseId} className={local.picker}>
                <Input
                  allowClear
                  aria-label={ui('Fee.Filter')}
                  placeholder={ui('Fee.Query')}
                  prefix={<SearchOutlined />}
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  onPressEnter={(e) => e.preventDefault()}
                />
                <div
                  role="group"
                  aria-label={ui('Fee.Choices')}
                  className={compact ? local.choices + ' ' + local.compact : local.choices}
                >
                  {visible.map((fee) => {
                    const unit = feeName({
                      id: fee.id,
                      displayName: fee.feeUnitDisplayName,
                      names: fee.feeUnitNames
                    })
                    return (
                      <Checkbox
                        key={fee.id}
                        checked={checked.has(fee.id)}
                        onChange={(e) => toggle([fee.id], e.target.checked)}
                      >
                        <span className={local.detail}>
                          <strong>{feeName(fee) || ui('Fee.Name') + ' #' + fee.id}</strong>
                          <small>
                            #{fee.id}
                            {unit && ' · ' + unit}
                            {fee.scopeLabel && ' · ' + fee.scopeLabel}
                            {fee.serviceLabel &&
                              ' · ' + ui('Fee.ServiceName', { name: fee.serviceLabel })}
                          </small>
                        </span>
                        {fee.isSale && <Tag color="blue">{ui('Fee.Sales')}</Tag>}
                        {fee.isBuy && <Tag color="cyan">{ui('Fee.Purchase')}</Tag>}
                      </Checkbox>
                    )
                  })}
                  {!visible.length && <div className={local.none}>{ui('Fee.NoMatch')}</div>}
                </div>
              </div>
            ))}
        </div>
      </ConfigProvider>
    </EditorDrawer>
  )
}
