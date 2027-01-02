import useLanguage from '@shared/i18n/useLanguage'
import styles from './index.module.css'
import { usePageSize } from '@shared/hooks/useListPreferences'
import { presentationFor } from './DesktopTable'
import { mobileCard } from './MobileCards'
import { useState } from 'react'
import { usePageTitle } from '@/branding'
import { dataRoleResource } from '@/resources/definitions'
import type { DataRoleDto } from '@/types/Auth/DataRole'
import ResourceCrudPage from '@/pages/Crud/ResourceCrudPage'
import GrantDrawer from './GrantDrawer'

export default function DataRolePage() {
  const {
    reference: { text }
  } = useLanguage()

  usePageTitle(text('DataRole.Title'))
  const [size, setSize] = usePageSize('/auth/data-role')
  const [drawer, setDrawer] = useState<{ role: DataRoleDto; initialTab: 'rules' | 'members' }>()
  const presentation = presentationFor((role, initialTab) => setDrawer({ role, initialTab }))
  return (
    <>
      <ResourceCrudPage
        resource={dataRoleResource}
        size={size}
        onSizeChange={setSize}
        presentation={presentation}
        mobileCard={(row, actions) =>
          mobileCard(
            row,
            <footer className={styles.cardActions}>{actions}</footer>,
            presentation.treeName(row, row.roleName || row.roleCode)
          )
        }
      />
      {drawer && <GrantDrawer {...drawer} onClose={() => setDrawer(undefined)} />}
    </>
  )
}
