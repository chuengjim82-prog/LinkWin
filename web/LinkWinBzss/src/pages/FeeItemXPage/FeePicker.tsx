import EditorDrawer from '@shared/components/EditorDrawer'
import { useState, type ReactNode } from 'react'
import { Button, ConfigProvider, Checkbox, Input, Spin, Select, Tag } from 'antd'
import { SearchOutlined } from '@ant-design/icons'
import type { BaseService, Choice } from '@/api/feeItemX'
import useFeeName from '@/components/useFeeName'
import local from './index.module.css'

type Props = {
  compact?: boolean
  options: (Choice & { scopeLabel?: string; serviceLabel?: string })[] | undefined
  confirmText?: string
  emptyText?: string
  baseId: number
  services?: BaseService[]
  onServiceChange?: (id: number) => void
  title?: string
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
  compact = false,
  options,
  selected,
  onChange,
  baseId,
  services = [],
  title = '新增业务收支项目',
  children,
  confirmDisabled,
  confirmText = '确认',
  emptyText = '当前范围没有可添加的费用项目',
  onServiceChange,
  loadError,
  saving,
  error,
  onConfirm,
  onClose
}: Props) {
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
              全选当前结果
            </Checkbox>
            <span aria-live="polite">已选 {selected.length} 项</span>
            <Button
              type="link"
              size="small"
              disabled={saving || !selected.length}
              onClick={() => onChange([])}
            >
              清空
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
          {confirmText}
        </Button>
      }
    >
      <ConfigProvider componentDisabled={saving}>
        <div className={local.add}>
          {onServiceChange ? (
            <Select<number>
              className={local.service}
              aria-label="基础服务"
              prefix="基础服务"
              value={baseId}
              loading={!options && !loadError}
              disabled={saving || !options}
              showSearch={{ optionFilterProp: 'searchText' }}
              options={[
                { value: 0, label: '未指定', searchText: '未指定' },
                ...services
                  .filter((x) => x.isActived !== false)
                  .map((x) => ({
                    value: x.id,
                    label: feeName(x) || x.code,
                    searchText: feeOption(x).searchText + ' ' + x.code
                  }))
              ]}
              onChange={(id) => {
                setKeyword('')
                onServiceChange(id)
              }}
            />
          ) : (
            children
          )}
          {loadError ||
            (!options ? (
              <Spin size="small" />
            ) : !options.length ? (
              <span className={local.note}>{emptyText}</span>
            ) : (
              <div key={baseId} className={local.picker}>
                <Input
                  allowClear
                  aria-label="筛选费用项目"
                  placeholder="搜索费用名称、编号或单位"
                  prefix={<SearchOutlined />}
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  onPressEnter={(e) => e.preventDefault()}
                />
                <div
                  role="group"
                  aria-label="可选费用项目"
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
                          <strong>{feeName(fee) || '费用 #' + fee.id}</strong>
                          <small>
                            #{fee.id}
                            {unit && ' · ' + unit}
                            {fee.scopeLabel && ' · ' + fee.scopeLabel}
                            {fee.serviceLabel && ' · 基础服务：' + fee.serviceLabel}
                          </small>
                        </span>
                        {fee.isSale && <Tag color="blue">销售</Tag>}
                        {fee.isBuy && <Tag color="cyan">采购</Tag>}
                      </Checkbox>
                    )
                  })}
                  {!visible.length && <div className={local.none}>没有匹配的费用项目</div>}
                </div>
              </div>
            ))}
        </div>
      </ConfigProvider>
    </EditorDrawer>
  )
}
