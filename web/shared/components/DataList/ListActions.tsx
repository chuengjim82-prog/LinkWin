import { Button, Popconfirm, Tooltip, type PopconfirmProps } from 'antd'
import { DeleteOutlined, EditOutlined } from '@ant-design/icons'
import { useState, type ReactNode } from 'react'
import styles from './index.module.css'

type Props = {
  edit: () => void
  confirm: Partial<PopconfirmProps>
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
  const [confirming, setConfirming] = useState(false)
  return (
    <div className={styles.actions}>
      {beforeEdit}
      <Tooltip title={labels ? null : (editHint ?? '编辑')}>
        <Button
          type="text"
          size="small"
          icon={<EditOutlined />}
          aria-label={'编辑' + label}
          disabled={disabled}
          onClick={edit}
        >
          {labels ? '编辑' : null}
        </Button>
      </Tooltip>
      {afterEdit}
      <Popconfirm
        title="确认删除？"
        {...confirm}
        onOpenChange={(open) => {
          setConfirming(open)
          confirm.onOpenChange?.(open)
        }}
      >
        <Tooltip
          title={
            confirming ? null : deleteHint === undefined ? (labels ? null : '删除') : deleteHint
          }
        >
          <Button
            type="text"
            size="small"
            danger
            icon={<DeleteOutlined />}
            aria-label={'删除' + label}
            disabled={disabled || !!confirm.disabled}
          >
            {labels ? '删除' : null}
          </Button>
        </Tooltip>
      </Popconfirm>
    </div>
  )
}
