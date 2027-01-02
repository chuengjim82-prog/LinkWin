import { getLanguage } from '@shared/i18n/languageStore'
import type { referenceTexts } from '@shared/i18n/reference'
import { dataInfoApi } from '@/api/Auth/DataInfo'
import { crudInfoApi } from '@/api/Auth/CrudInfo'
import { crudRoleApi } from '@/api/Auth/CrudRole'
import { dataRoleApi } from '@/api/Auth/DataRole'
import { buildTree, validateTreeResult } from './tree'

export type CrudRelationKind = 'crudRole' | 'dataRole' | 'crudInfoId' | 'dataInfoId'
export const crudRelationNames = {
  dataInfoId: 'DataInfo.Title',
  crudRole: 'CrudRole.Title',
  dataRole: 'DataRole.Title',
  crudInfoId: 'CrudInfo.Title'
} as const

interface RelationNode {
  disabled?: boolean
  id: number
  parentId: number
  name: string | null
  sortIndex: number | null
  appsId: number | null
}

export async function loadCrudRelationOptions(
  kind: CrudRelationKind,
  text?: ReturnType<typeof referenceTexts>['text']
) {
  let nodes: RelationNode[]
  if (kind === 'dataInfoId') {
    const data = await dataInfoApi.all()
    validateTreeResult(data)
    nodes = data.items.map((row) => ({
      ...row,
      name: row.displayName,
      disabled: row.dataType !== 2
    }))
  } else if (kind === 'crudRole' || kind === 'dataRole') {
    const data = await (kind === 'crudRole' ? crudRoleApi : dataRoleApi).all()
    validateTreeResult(data)
    nodes = data.items.map((row) => ({ ...row, name: row.roleName }))
  } else {
    const data = await crudInfoApi.all()
    validateTreeResult(data)
    nodes = data.items.map((row) => ({ ...row, name: row.crudName }))
  }
  const { ui, reference } = getLanguage()
  const model = buildTree(nodes, {
    nameField: 'name',
    searchFields: ['name', 'id'],
    parentId: (row) => row.parentId,
    sortIndex: (row) => row.sortIndex,
    ...(kind === 'crudInfoId' || kind === 'dataInfoId'
      ? { appId: (row: RelationNode) => row.appsId }
      : {})
  })
  return model.sorted.map((row) => ({
    ...(row.disabled ? { disabled: true } : {}),
    id: row.id,
    // 异常父链提升到根节点，避免历史关联无法展示或选择。
    pId: model.issues.get(row.id) ? 0 : row.parentId,
    value: row.id,
    name: row.name,
    title:
      kind === 'dataInfoId' && text
        ? text('CrudInfo.ResourceLabel', {
            name: row.name || text('CrudInfo.ResourceUnnamed'),
            id: row.id
          })
        : ui('Form.WithId', {
            name:
              row.name ||
              ui('Form.UnnamedEntity', { name: reference.text(crudRelationNames[kind]) }),
            id: row.id
          }),
    searchText: `${row.name ?? ''} ${row.id}`
  }))
}
