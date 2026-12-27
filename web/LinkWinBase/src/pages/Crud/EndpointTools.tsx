import { useEditGuard } from '@shared/hooks/useEditGuard'
import { useRef, useState, type ReactNode } from 'react'
import { ApiOutlined, DeleteOutlined, EditOutlined } from '@ant-design/icons'
import { Button, Modal, Tooltip, message } from 'antd'
import dialogStyles from '@shared/components/ResourceDialog.module.css'
import useLanguage from '@shared/i18n/useLanguage'
import { crudItemResource } from '@/resources/definitions'
import type { CrudItemForm } from '@/resources/forms/auth'
import type { CrudItemDto } from '@/types/Auth/CrudItem'
import { FormValueError } from '@/resources/formValues'
import { useApp } from '@/store/AppContext'
import ResourceEditForm from './ResourceEditForm'
import type { TreeModel } from './tree'

type Props = {
  featureId: number
  item: CrudItemDto | undefined
  tree: TreeModel<CrudItemDto> | undefined
  denied: string[]
  blocked: boolean
  reload: (endpointId?: number) => void
  children: ReactNode
}

export default function EndpointTools({
  featureId,
  item,
  tree,
  denied,
  blocked,
  reload,
  children
}: Props) {
  const { ui, reference } = useLanguage()
  const { isCurrentSession } = useApp()
  const [dialog, setDialog] = useState<'edit' | 'delete'>()
  const [saving, setSaving] = useState(false)
  const pending = useRef(false)
  const canEdit = item
    ? !denied.includes('edit') && !denied.includes('update')
    : !denied.includes('create')
  const canDelete = item && !denied.includes('delete')
  const hasChildren = !!item && !!tree?.children.get(item.id)?.length
  const title = reference.text(item ? 'CrudItem.Edit' : 'CrudItem.Add')
  const remove = reference.text('CrudItem.Remove')
  const formId = 'feature-api-' + featureId
  const guard = useEditGuard(() => setDialog(undefined), dialog)
  const close = () => {
    if (!pending.current) guard.cancel()
  }

  async function submit(values?: CrudItemForm) {
    if (pending.current || blocked || !isCurrentSession()) return
    if (values ? !canEdit : !canDelete || hasChildren) return
    pending.current = true
    setSaving(true)
    try {
      let id
      if (values) {
        const input = { ...values, parentId: values.parentId ?? 0 }
        if (item) {
          await crudItemResource.api.update(item.id, crudItemResource.toUpdate(input))
          id = item.id
        } else {
          id = await crudItemResource.api.create(crudItemResource.toCreate(input))
        }
      } else if (item) {
        await crudItemResource.api.remove(item.id)
      }
      if (!isCurrentSession()) return
      setDialog(undefined)
      message.success(ui(values ? 'Message.Saved' : 'Message.Deleted'))
      reload(id)
    } catch (error) {
      if (error instanceof FormValueError) message.error(error.message)
    } finally {
      pending.current = false
      setSaving(false)
    }
  }

  function editor() {
    const page = reference.page(crudItemResource.path, true)
    const resource = {
      ...crudItemResource,
      fields: crudItemResource.fields
        .filter((field) => field.name !== 'parentId' || !!item?.parentId)
        .map((field) => ({ ...field, label: page?.field(field.name, field.label) ?? field.label }))
    }
    return (
      <ResourceEditForm
        onEdited={guard.mark}
        formId={formId}
        resource={resource}
        editingId={item?.id ?? null}
        initialValues={{ ...resource.toForm(item), crudInfoId: item?.crudInfoId ?? featureId }}
        treeModel={tree}
        active
        saving={saving}
        onSubmit={submit}
      />
    )
  }

  return (
    <>
      {children}
      {canEdit && (
        <Tooltip title={title}>
          <Button
            type="text"
            size="small"
            aria-label={title}
            icon={item ? <EditOutlined /> : <ApiOutlined />}
            disabled={blocked || saving}
            onClick={() => setDialog('edit')}
          />
        </Tooltip>
      )}
      {canDelete && (
        <Tooltip title={hasChildren ? ui('Message.RemoveChildren') : remove}>
          <Button
            type="text"
            size="small"
            danger
            aria-label={remove}
            icon={<DeleteOutlined />}
            disabled={blocked || saving || hasChildren}
            onClick={() => setDialog('delete')}
          />
        </Tooltip>
      )}
      {dialog === 'edit' && canEdit && (
        <Modal
          open
          centered
          width={560}
          className={dialogStyles.dialog ?? ''}
          classNames={{ container: dialogStyles.container ?? '', body: dialogStyles.body ?? '' }}
          title={title}
          onCancel={close}
          confirmLoading={saving}
          okText={ui('Button.Confirm')}
          cancelText={ui('Button.Cancel')}
          okButtonProps={{
            'aria-keyshortcuts': 'Control+S Meta+S',
            disabled: blocked,
            htmlType: 'submit',
            form: formId
          }}
        >
          {editor()}
        </Modal>
      )}
      {dialog === 'delete' && item && canDelete && (
        <Modal
          open
          centered
          title={remove}
          onCancel={close}
          onOk={() => void submit()}
          confirmLoading={saving}
          okText={ui('Button.Delete')}
          cancelText={ui('Button.Cancel')}
          okButtonProps={{ danger: true, disabled: blocked || hasChildren }}
        >
          {item.method} {item.apiPath}
        </Modal>
      )}
    </>
  )
}
