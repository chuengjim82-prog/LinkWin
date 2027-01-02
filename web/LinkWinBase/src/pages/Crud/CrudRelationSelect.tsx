import useLanguage from '@shared/i18n/useLanguage'
import type { Ref } from 'react'
import { Button, Spin, TreeSelect, type GetRef, type TreeSelectProps } from 'antd'
import { crudRelationNames, type CrudRelationKind } from './crudRelation'
import { useCrudRelationOptions } from './useCrudRelationOptions'

type Props = Pick<
  TreeSelectProps<number | null>,
  'id' | 'onBlur' | 'onFocus' | 'aria-describedby' | 'aria-invalid' | 'aria-required'
> & {
  ref?: Ref<GetRef<typeof TreeSelect>>
  value?: number | null
  onChange?: (value: number | null) => void
  kind: CrudRelationKind
  active: boolean
  disabled: boolean
}

export default function CrudRelationSelect({
  kind,
  value,
  onChange,
  active,
  disabled,
  ...props
}: Props) {
  const {
    ui,
    reference: { text }
  } = useLanguage()
  const data = kind === 'dataInfoId'
  const { options, loading, failed, retry, label } = useCrudRelationOptions(kind, active)
  const name = text(crudRelationNames[kind])
  const missing = value != null && !options.some((option) => option.value === value)
  // 失效关联只供编辑回显，不作为新候选；保留包括 0 在内的历史值。
  const treeData = missing
    ? [
        ...options,
        { id: value, pId: value === 0 ? null : 0, value, title: label(value), disabled: true }
      ]
    : options
  return (
    <>
      <TreeSelect<number | null | undefined>
        {...props}
        style={{ width: '100%' }}
        value={value ?? undefined}
        onChange={(nextValue) => {
          if (active && !disabled) onChange?.(nextValue ?? null)
        }}
        disabled={!active || disabled}
        allowClear
        loading={loading}
        showSearch={{ treeNodeFilterProp: 'searchText' }}
        treeDefaultExpandAll
        treeDataSimpleMode={{ id: 'id', pId: 'pId', rootPId: 0 }}
        treeData={treeData}
        placeholder={data ? text('CrudInfo.SelectResource') : ui('Form.FindRelation', { name })}
        notFoundContent={
          loading ? (
            <Spin size="small" />
          ) : data ? (
            text(failed ? 'CrudInfo.ResourceFailed' : 'CrudInfo.ResourceEmpty')
          ) : failed ? (
            ui('Form.EntityFailed', { name })
          ) : (
            ui('Form.EntityNoMatch', { name })
          )
        }
        onInputKeyDown={(event) => {
          if (event.key === 'Enter') event.preventDefault()
        }}
      />
      {failed ? (
        <div role="alert">
          {data ? text('CrudInfo.ResourceKept') : ui('Form.LinkKept', { name })}
          <Button type="link" size="small" disabled={!active || disabled} onClick={retry}>
            {ui('Button.TryAgain')}
          </Button>
        </div>
      ) : missing && !loading ? (
        <div role="status">
          {data ? text('CrudInfo.ResourceMissing') : ui('Form.LinkMissing', { name })}
        </div>
      ) : null}
    </>
  )
}
