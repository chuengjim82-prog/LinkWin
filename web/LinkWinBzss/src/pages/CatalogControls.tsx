import EditorDrawer from '@shared/components/EditorDrawer'
import editor from '@shared/components/EditorDrawer.module.css'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Checkbox, Pagination, Popconfirm, Spin, Tooltip, message } from 'antd'
import { DeleteOutlined, EditOutlined } from '@ant-design/icons'
import { ApiError, api } from '@/api'
import useMediaQuery from '@/components/useMediaQuery'
import type { ResourceFormDef } from '@/resources'
import { ResourceDialog } from './ResourceDialog'
import common from './ResourcePage.module.css'
import styles from './OptionsPage.module.css'

type Query = { keyword: string; page: number; size: number }

export function Actions({
  labels = false,
  resource,
  row,
  name,
  edit,
  removed
}: {
  labels?: boolean
  resource: ResourceFormDef
  row: { id: number }
  name: string
  edit: () => void
  removed: () => void
}) {
  const navigate = useNavigate()
  async function remove() {
    try {
      await api(`${resource.apiRoot ?? '/bzss/api'}${resource.path}/${row.id}`, {
        method: 'DELETE'
      })
      message.success('删除成功')
      removed()
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) navigate('/login', { replace: true })
      else message.error(error instanceof Error ? error.message : '删除失败')
    }
  }

  return (
    <div className={styles.actions}>
      <Tooltip title={labels ? null : '编辑'}>
        <Button
          type="text"
          size="small"
          className={common.editButton}
          icon={<EditOutlined />}
          aria-label={`编辑${resource.title} ${name}`}
          onClick={edit}
        >
          {labels ? '编辑' : null}
        </Button>
      </Tooltip>
      <Popconfirm title={`确认删除${resource.title}「${name}」？`} onConfirm={remove}>
        <Button
          type="text"
          size="small"
          danger
          className={common.deleteButton}
          icon={<DeleteOutlined />}
          title="删除"
          aria-label={`删除${resource.title} ${name}`}
        >
          {labels ? '删除' : null}
        </Button>
      </Popconfirm>
    </div>
  )
}

export function Pager({
  query,
  total,
  change,
  compact
}: {
  query: Query
  total: number
  change: (query: Query) => void
  compact: boolean
}) {
  const narrow = useMediaQuery('(max-width: 767px)')
  if (total === 0) return null
  return (
    <Pagination
      size="small"
      current={query.page}
      pageSize={query.size}
      total={total}
      simple={narrow ? { readOnly: true } : compact}
      showSizeChanger={!compact}
      showQuickJumper={!compact}
      showTotal={(count) => `共 ${count} 条`}
      onChange={(page, size) => change({ ...query, page: size === query.size ? page : 1, size })}
    />
  )
}

export function Overlay({
  loading,
  error,
  retry
}: {
  loading: boolean
  error: string
  retry: () => void
}) {
  if (loading)
    return (
      <div className={common.loadingMask} role="status">
        <Spin />
        正在加载
      </div>
    )
  if (!error) return null
  return (
    <div className={common.failureMask} role="alert">
      <span>{error}</span>
      <Button size="small" onClick={retry}>
        重新加载
      </Button>
    </div>
  )
}

export function CatalogEditor({
  mobileDrawer = false,
  ...props
}: React.ComponentProps<typeof ResourceDialog> & { mobileDrawer?: boolean }) {
  const [checked, setChecked] = useState(true)
  const canContinue = props.resource.key === 'fee-units' && props.editing === null
  return (
    <ResourceDialog
      {...props}
      page={{
        keepAdding: canContinue && checked,
        formClass: editor.fields,
        fieldClass: (field) => (field.type === 'bool' ? editor.toggle : undefined),
        render: (form, title, saving, formId, error) => (
          <EditorDrawer
            mobileDrawer={mobileDrawer}
            title={title}
            onCancel={props.onCancel}
            saving={saving}
            error={error}
            formId={formId}
            footerStart={
              canContinue && (
                <Checkbox
                  styles={{ icon: { borderRadius: 0 } }}
                  checked={checked}
                  disabled={saving}
                  onChange={(event) => setChecked(event.target.checked)}
                >
                  保存后继续新增
                </Checkbox>
              )
            }
          >
            {form}
          </EditorDrawer>
        )
      }}
    />
  )
}
