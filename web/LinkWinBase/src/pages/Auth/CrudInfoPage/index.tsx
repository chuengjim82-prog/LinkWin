import useResourcePage from '@/pages/Crud/useResourcePage'
import { widths, cell } from './DesktopTable'
import { cardTitle } from './MobileCards'
import styles from './index.module.css'
import { Result, Spin } from 'antd'
import useLanguage from '@shared/i18n/useLanguage'
import { crudInfoResource, crudItemResource } from '@/resources/definitions'
import type { ResourceDef } from '@/resources/types'
import type { CrudInfoForm } from '@/resources/forms/auth'
import type { CrudInfoDto, CrudInfoCreateDto, CrudInfoUpdateDto } from '@/types/Auth/CrudInfo'
import type { CrudItemDto } from '@/types/Auth/CrudItem'
import { featurePath, findMenu } from '@/layouts/featureMenus'
import { useApp } from '@/store/AppContext'
import ResourceCrudPage from '@/pages/Crud/ResourceCrudPage'
import { buildTree, validateTreeResult, type TreeModel } from '@/pages/Crud/tree'
import EndpointTools from '@/pages/Crud/EndpointTools'
import PermissionCheck from '@/pages/Crud/PermissionCheck'

export type Feature = CrudInfoDto & { endpoint?: CrudItemDto; apiTree?: TreeModel<CrudItemDto> }
type FeatureResource = ResourceDef<Feature, CrudInfoForm, CrudInfoCreateDto, CrudInfoUpdateDto>

// 两张表的主键都是正 int。只在树视图内给接口分配独立的键空间。
function endpointKey(id: number) {
  return 2 ** 31 + id
}

async function loadTree() {
  const [features, endpoints] = await Promise.all([
    crudInfoResource.load(),
    crudItemResource.load()
  ])
  validateTreeResult(features)
  validateTreeResult(endpoints)
  const owners = new Map(features.items.map((row) => [row.id, row]))
  const apiTree = buildTree(endpoints.items, crudItemResource.tree)
  const items: Feature[] = features.items.map((row) => ({ ...row, apiTree }))
  for (const endpoint of endpoints.items) {
    const owner = owners.get(endpoint.crudInfoId)
    const name = endpoint.method + ' ' + endpoint.apiPath
    items.push({
      ...endpoint,
      endpoint,
      apiTree,
      id: endpointKey(endpoint.id),
      parentId: owner?.id ?? -1,
      appsId: owner?.appsId ?? 0,
      nameLtId: 0,
      names: {},
      displayName: name,
      crudName: name,
      crudType: 0,
      crudCode: endpoint.action,
      dataInfoId: 0,
      sortIndex: 2147483647
    })
  }
  return { items, total: items.length }
}

const combined: FeatureResource = {
  ...crudInfoResource,
  load: loadTree,
  tree: {
    ...crudInfoResource.tree,
    canParent: (row) => !row.endpoint
  }
}

export default function CrudInfoPage() {
  const props = useResourcePage(combined)
  const { menus, menusReady } = useApp()
  const {
    reference: { text }
  } = useLanguage()
  const feature = findMenu(menus, featurePath)
  if (!menusReady) return <Spin />
  if (!feature || feature.deniedActions?.includes('query'))
    return <Result status="403" title={text('CrudItem.NoAccess')} />
  return (
    <ResourceCrudPage
      {...props}
      resource={combined}
      layout={{ widths, cardTitle, className: styles.page }}
      presentation={{
        actionWidth: 184,
        toolbarAction: <PermissionCheck />,
        cell,
        actions: (row, defaults, blocked, reload) => (
          <EndpointTools
            featureId={row.id}
            tree={row.apiTree}
            item={row.endpoint}
            denied={feature.deniedActions ?? []}
            blocked={blocked}
            reload={(id) => reload(id === undefined ? undefined : endpointKey(id))}
          >
            {!row.endpoint && defaults}
          </EndpointTools>
        )
      }}
    />
  )
}
