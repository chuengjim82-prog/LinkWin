import { Result, Spin, Tag } from 'antd'
import useLanguage from '@shared/i18n/useLanguage'
import { crudInfoResource, crudItemResource } from '@/resources/definitions'
import type { ResourcePageProps, ResourceDef } from '@/resources/types'
import type { CrudInfoForm } from '@/resources/forms/auth'
import type { CrudInfoDto, CrudItemDto, CrudInfoCreateDto, CrudInfoUpdateDto } from '@/types/auth'
import { endpointPath, featurePath, findMenu } from '@/layouts/featureMenus'
import { useApp } from '@/store/AppContext'
import ResourceCrudPage from './ResourceCrudPage'
import { buildTree, validateTreeResult, type TreeModel } from './tree'
import EndpointTools from './EndpointTools'

type Feature = CrudInfoDto & { endpoint?: CrudItemDto; apiTree?: TreeModel<CrudItemDto> }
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

function cell(row: Feature, field: string) {
  const item = row.endpoint
  if (!item) return undefined
  switch (field) {
    case 'id':
      return item.id
    case 'names':
      return (
        <span title={row.crudName}>
          <Tag color="blue">{item.method}</Tag>
          {item.apiPath}
        </span>
      )
    case 'crudType':
      return 'API'
    case 'crudCode':
      return item.action
    case 'dataInfoId':
    case 'sortIndex':
      return '—'
    default:
      return undefined
  }
}

export default function FeaturePage(props: ResourcePageProps) {
  const { menus, menusReady } = useApp()
  const {
    reference: { text }
  } = useLanguage()
  const feature = findMenu(menus, featurePath)
  const endpoint = findMenu(menus, endpointPath)
  if (!menusReady) return <Spin />
  if (!feature) return <Result status="403" title={text('CrudItem.NoAccess')} />
  if (!endpoint || endpoint.deniedActions?.includes('query')) {
    return <ResourceCrudPage {...props} resource={crudInfoResource} />
  }
  return (
    <ResourceCrudPage
      {...props}
      resource={combined}
      presentation={{
        actionWidth: 184,
        cell,
        actions: (row, defaults, blocked, reload) => (
          <EndpointTools
            featureId={row.id}
            tree={row.apiTree}
            item={row.endpoint}
            denied={endpoint.deniedActions ?? []}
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
