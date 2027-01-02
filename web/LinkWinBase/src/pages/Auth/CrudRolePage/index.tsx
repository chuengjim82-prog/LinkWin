import useLanguage from '@shared/i18n/useLanguage'
import styles from './index.module.css'
import { usePageSize } from '@shared/hooks/useListPreferences'
import { presentationFor } from './DesktopTable'
import { mobileCard } from './MobileCards'
import { useState } from 'react'
import { usePageTitle } from '@/branding'
import { crudRoleResource } from '@/resources/definitions'
import type { CrudRoleDto } from '@/types/Auth/CrudRole'
import ResourceCrudPage from '@/pages/Crud/ResourceCrudPage'
import GrantDrawer from './GrantDrawer'

export default function CrudRolePage() {
  const {
    reference: { text }
  } = useLanguage()

  usePageTitle(text('CrudRole.Title'))
  const [size, setSize] = usePageSize('/auth/crud-role')
  const [drawer, setDrawer] = useState<{ role: CrudRoleDto; initialTab: 'features' | 'members' }>()
  const presentation = presentationFor((role, initialTab) => setDrawer({ role, initialTab }))
  return (
    <>
      <ResourceCrudPage
        resource={crudRoleResource}
        size={size}
        onSizeChange={setSize}
        presentation={presentation}
        mobileCard={(row, actions) =>
          mobileCard(
            row,
            <footer className={styles.row}>{actions}</footer>,
            presentation.treeName(row, row.roleName || row.roleCode)
          )
        }
      />
      {drawer && <GrantDrawer {...drawer} onClose={() => setDrawer(undefined)} />}
    </>
  )
}
