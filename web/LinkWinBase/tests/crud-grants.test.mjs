import test from 'node:test'
import assert from 'node:assert/strict'
import {
  branches,
  changes,
  filterBranches,
  matching,
  toggle
} from '../src/pages/CrudRolePage/grants.ts'

const data = {
  version: 'a',
  selected: [9],
  members: [{ userId: 7, begDate: null, endDate: null }],
  menus: [{ id: 11, parentId: 0, featureId: 1, name: '客户管理' }],
  features: [
    { id: 1, parentId: 0, code: 'customer.view', name: '查看客户' },
    { id: 2, parentId: 1, code: 'customer.lookup', name: '引用客户' },
    { id: 3, parentId: 1, code: 'customer.delete', name: '删除客户' },
    { id: 9, parentId: 0, code: 'other.view', name: '其他' }
  ]
}

test('角色授权按匹配项勾选页面及列表引用，保留其他授权', () => {
  const visible = filterBranches(branches(data), 'customer.view')
  const next = toggle(data, new Set(data.selected), matching(visible, 'customer.view'), true)
  assert.deepEqual(changes(data, next, data.members), {
    version: 'a',
    add: [1, 2],
    remove: [],
    members: [],
    removeUsers: []
  })
})

test('匹配操作时父节点只作定位，取消勾选不影响其他操作', () => {
  const visible = filterBranches(branches(data), '删除')
  const next = toggle(data, new Set([1, 2, 3]), matching(visible, '删除'), false)
  assert.deepEqual([...next], [1, 2])
  assert.deepEqual([...toggle(data, next, [data.features[0]], false)], [2])
})

test('有效期编辑、成员移除和新授权分别计算', () => {
  const other = { userId: 8, begDate: null, endDate: null }
  const member = { ...data.members[0], endDate: '2030-01-01' }
  assert.deepEqual(changes(data, new Set(data.selected), [member, other]).members, [member, other])
  assert.deepEqual(changes(data, new Set(), []).removeUsers, [7])
})
