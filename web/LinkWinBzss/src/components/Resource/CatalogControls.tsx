import useLanguage from '@shared/i18n/useLanguage'
import { LIST_PAGE_SIZE_OPTIONS } from '@shared/hooks/useListPreferences'
import FormSection from '@shared/components/FormSection'
import EditorDrawer from '@shared/components/EditorDrawer'
import editor from '@shared/components/EditorDrawer.module.css'
import { useNavigate } from 'react-router-dom'
import { Button, Pagination, Spin, message } from 'antd'
import { ListActions } from '@shared/components/DataList'
import { ApiError, api } from '@/api'
import useMediaQuery from '@/components/useMediaQuery'
import type { ResourceFormDef } from '@/resources'
import { ResourceDialog } from './ResourceDialog'
import common from './ResourcePage.module.css'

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
  const { ui } = useLanguage()
  const navigate = useNavigate()
  async function remove() {
    try {
      await api(`${resource.apiRoot ?? '/bzss/api'}${resource.path}/${row.id}`, {
        method: 'DELETE'
      })
      message.success(ui('Message.Deleted'))
      removed()
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) navigate('/login', { replace: true })
      else message.error(error instanceof Error ? error.message : ui('Message.DeleteFailed'))
    }
  }

  return (
    <ListActions
      edit={edit}
      labels={labels}
      label={resource.title + ' ' + name}
      confirm={{
        title: ui('Message.DeleteNamed', { type: resource.title, name }),
        onConfirm: remove
      }}
    />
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
  const { ui } = useLanguage()
  const narrow = useMediaQuery('(max-width: 767px)')
  if (total === 0) return null
  return (
    <Pagination
      size="small"
      current={query.page}
      pageSize={query.size}
      pageSizeOptions={[...LIST_PAGE_SIZE_OPTIONS]}
      total={total}
      simple={narrow ? { readOnly: true } : compact}
      showSizeChanger={!compact}
      showQuickJumper={!compact}
      showTotal={(count) => ui('Table.Total', { count })}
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
  const { ui } = useLanguage()
  if (loading)
    return (
      <div className={common.loadingMask} role="status">
        <Spin />
        {ui('Message.LoadingShort')}
      </div>
    )
  if (!error) return null
  return (
    <div className={common.failureMask} role="alert">
      <span>{error}</span>
      <Button size="small" onClick={retry}>
        {ui('Button.Reload')}
      </Button>
    </div>
  )
}

export function CatalogEditor({
  mobileDrawer = false,
  moreFields,
  ...props
}: React.ComponentProps<typeof ResourceDialog> & {
  mobileDrawer?: boolean
  moreFields?: string[]
}) {
  const { ui } = useLanguage()
  const twoColumn = props.resource.fields.length > 6
  const stacked = [
    'countries',
    'cities',
    'currencies',
    'suppliers',
    'customers',
    'serv4-item-costs'
  ].includes(props.resource.key ?? '')
  const formClass = twoColumn
    ? `${editor.fields} ${editor.twoColumn}`
    : stacked
      ? `${editor.fields} ${editor.stacked}`
      : editor.fields
  return (
    <ResourceDialog
      {...props}
      fieldGroup={
        moreFields
          ? {
              names: moreFields,
              render: (fields) => (
                <FormSection title={ui('Form.Settings')}>
                  <div
                    className={
                      moreFields.length > 3 ? `${editor.fields} ${editor.twoColumn}` : editor.fields
                    }
                  >
                    {fields}
                  </div>
                </FormSection>
              )
            }
          : props.fieldGroup
      }
      page={{
        formClass,
        fieldClass: (field) =>
          field.type === 'bool' && props.resource.key !== 'serv4-item-costs'
            ? editor.toggle
            : undefined,
        render: (form, title, saving, formId, error, continueAdding, cancel) => (
          <EditorDrawer
            mobileDrawer={mobileDrawer}
            width={twoColumn ? 640 : 520}
            title={title}
            onCancel={cancel}
            saving={saving}
            error={error}
            formId={formId}
            footerStart={continueAdding}
          >
            {form}
          </EditorDrawer>
        )
      }}
    />
  )
}
