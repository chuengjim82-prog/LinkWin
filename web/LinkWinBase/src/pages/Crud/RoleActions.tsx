import { getLanguage } from '@shared/i18n/useLanguage'
import { KeyOutlined } from '@ant-design/icons'
import { Button, Tooltip } from 'antd'
import styles from './RoleActions.module.css'

function memberAction(open: () => void) {
  const {
    reference: { text }
  } = getLanguage()

  return (
    <Tooltip title={text('RolePermission.Members')}>
      <Button
        aria-label={text('RolePermission.Members')}
        className={styles.membersButton ?? ''}
        type="text"
        size="small"
        icon={<KeyOutlined />}
        onClick={(event) => {
          event.stopPropagation()
          open()
        }}
      />
    </Tooltip>
  )
}

export function roleActions<R, T extends 'features' | 'rules'>(
  title: string,
  tab: T,
  open: (row: R, initialTab: T | 'members') => void
) {
  const treeName = (row: R, label: React.ReactNode) => (
    <button
      type="button"
      title={title}
      className={styles.grant}
      onClick={(event) => {
        event.stopPropagation()
        open(row, tab)
      }}
    >
      {label}
    </button>
  )
  return {
    treeName,
    actionWidth: 160,
    actions: (row: R, defaults: React.ReactNode) => (
      <>
        {memberAction(() => open(row, 'members'))}
        {defaults}
      </>
    )
  }
}
