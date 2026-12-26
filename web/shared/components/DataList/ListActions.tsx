import { useFunctionAccess } from '../../useFunctionAccess'
import useLanguage from '../../i18n/useLanguage'
import { Button, Popconfirm, Tooltip, type PopconfirmProps } from 'antd'
import { DeleteOutlined, EditOutlined } from '@ant-design/icons'
import { useState, type ReactNode } from 'react'
import styles from './index.module.css'

type Props = {
  edit: () => void
  confirm: Omit<Partial<PopconfirmProps>, 'onConfirm'> & {
    onConfirm?: (event?: React.MouseEvent<HTMLElement>) => void | Promise<void>
  }
  label?: string
  labels?: boolean
  disabled?: boolean
  editHint?: ReactNode
  deleteHint?: ReactNode
  beforeEdit?: ReactNode
  afterEdit?: ReactNode
}

export default function ListActions({
  edit,
  confirm,
  label = '',
  labels = false,
  disabled = false,
  editHint,
  deleteHint,
  beforeEdit,
  afterEdit
}: Props) {
  const { label: text, ui, actionName } = useLanguage()
  const can = useFunctionAccess()
  const [confirming, setConfirming] = useState(false)
  return (
    <div className={styles.actions}>
      {beforeEdit}
      {can('edit') && can('update') && (
        <Tooltip title={labels ? null : (editHint ?? text('Edit'))}>
          <Button
            type="text"
            size="small"
            icon={<EditOutlined />}
            aria-label={actionName(text('Edit'), label)}
            disabled={disabled}
            onClick={edit}
          >
            {labels ? text('Edit') : null}
          </Button>
        </Tooltip>
      )}
      {afterEdit}
      {can('delete') && (
        <Popconfirm
          title={text('ConfirmDelete')}
          okText={ui('Button.Confirm')}
          cancelText={text('Cancel')}
          {...confirm}
          onOpenChange={(open) => {
            setConfirming(open)
            confirm.onOpenChange?.(open)
          }}
        >
          <Tooltip
            title={
              confirming
                ? null
                : deleteHint === undefined
                  ? labels
                    ? null
                    : text('Delete')
                  : deleteHint
            }
          >
            <Button
              type="text"
              size="small"
              danger
              icon={<DeleteOutlined />}
              aria-label={actionName(text('Delete'), label)}
              disabled={disabled || !!confirm.disabled}
            >
              {labels ? text('Delete') : null}
            </Button>
          </Tooltip>
        </Popconfirm>
      )}
    </div>
  )
}
