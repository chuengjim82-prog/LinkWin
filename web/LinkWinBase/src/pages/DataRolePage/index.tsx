import styles from './index.module.css'
import { usePageSize } from '@shared/hooks/useListPreferences'
import { columns } from './DesktopTable'
import { mobileCard } from './MobileCards'
import { useState } from 'react'
import { Button } from 'antd'
import { usePageTitle } from '@/branding'
import { dataRoleResource } from '@/resources/definitions'
import type { DataRoleDto } from '@/types/auth'
import ResourceCrudPage from '../Crud/ResourceCrudPage'
import GrantDrawer from './GrantDrawer'

export default function DataRolePage() {
  usePageTitle('数据角色')
  const [size, setSize] = usePageSize('/auth/data-roles')
  const [role, setRole] = useState<DataRoleDto>()
  const grant = (row: DataRoleDto) => (
    <Button
      className={styles.grant ?? ''}
      type="link"
      onClick={(event) => {
        event.stopPropagation()
        setRole(row)
      }}
    >
      成员与范围
    </Button>
  )
  return (
    <>
      <ResourceCrudPage
        resource={dataRoleResource}
        size={size}
        onSizeChange={setSize}
        extraColumns={columns(grant)}
        mobileCard={(row, actions) => mobileCard(row, actions, grant)}
      />
      {role && <GrantDrawer role={role} onClose={() => setRole(undefined)} />}
    </>
  )
}
