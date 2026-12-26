import styles from './index.module.css'
import { usePageSize } from '@shared/hooks/useListPreferences'
import { columns } from './DesktopTable'
import { mobileCard } from './MobileCards'
import { useState } from 'react'
import { Button } from 'antd'
import { usePageTitle } from '@/branding'
import { crudRoleResource } from '@/resources/definitions'
import type { CrudRoleDto } from '@/types/auth'
import ResourceCrudPage from '../Crud/ResourceCrudPage'
import GrantDrawer from './GrantDrawer'

export default function CrudRolePage() {
  usePageTitle('功能角色')
  const [size, setSize] = usePageSize('/auth/crud-roles')
  const [role, setRole] = useState<CrudRoleDto>()
  const grant = (row: CrudRoleDto) => (
    <Button
      className={styles.grant ?? ''}
      type="link"
      onClick={(event) => {
        event.stopPropagation()
        setRole(row)
      }}
    >
      成员与授权
    </Button>
  )
  return (
    <>
      <ResourceCrudPage
        resource={crudRoleResource}
        size={size}
        onSizeChange={setSize}
        extraColumns={columns(grant)}
        mobileCard={(row, actions) => mobileCard(row, actions, grant)}
      />
      {role && <GrantDrawer role={role} onClose={() => setRole(undefined)} />}
    </>
  )
}
