import useResourcePage from '@/pages/Crud/useResourcePage'
import { widths } from './DesktopTable'
import { cardTitle } from './MobileCards'
import styles from './index.module.css'
import { appsInfoResource as resource } from '@/resources/definitions'
import ResourceCrudPage from '@/pages/Crud/ResourceCrudPage'

export default function AppsInfoPage() {
  const props = useResourcePage(resource)
  return (
    <ResourceCrudPage
      {...props}
      resource={resource}
      layout={{ widths, cardTitle, className: styles.page }}
    />
  )
}
