import test from 'node:test'
import assert from 'node:assert/strict'
import {
  branches,
  changes,
  filterBranches,
  lookupLabel,
  menuGroups,
  matching,
  remainingOperations,
  toggle
} from '../src/pages/Auth/CrudRolePage/grants.ts'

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

test('批量选择和自动联动只勾选允许转授的功能', () => {
  const scoped = { ...data, assignable: [1, 3] }
  assert.deepEqual(toggle(scoped, new Set(), data.features, true), new Set([1, 3]))
  assert.deepEqual(toggle(scoped, new Set(), [data.features[2]], true), new Set([1, 3]))
  assert.deepEqual(
    toggle({ ...data, readOnlyReason: '本人角色' }, new Set([1]), data.features, false),
    new Set([1])
  )
})

test('列表引用可按业务名称、原名和编码检索', () => {
  const feature = {
    id: 5,
    parentId: 0,
    code: 'serv2-type.lookup',
    name: 'BZSS · 列表引用 serv2-type'
  }
  const roots = branches({ menus: [], features: [feature] })
  for (const word of ['引用业务子类', '列表引用', 'serv2-type.lookup']) {
    assert.deepEqual(matching(roots, word, new Set(), 'all'), [feature])
  }
  assert.equal(lookupLabel({ code: 'fee-item-x-view.lookup' }), '引用业务收支定义')
  assert.equal(lookupLabel(data.features[1]), '引用客户')
})

test('翻译后的功能名称、中文别名和编码都能搜索，仍按授权状态过滤', () => {
  const feature = { id: 5, parentId: 0, code: 'serv2-type.lookup', name: 'BZSS' }
  const roots = branches({ menus: [], features: [feature] })
  const selected = new Set([5])
  for (const label of ['Look up business subtypes', 'استعلام عن أنواع الأعمال الفرعية']) {
    const find = (word, scope) => matching(roots, word, selected, scope, 'Menu access', () => label)
    for (const term of [label.toLowerCase(), '引用业务子类', feature.code]) {
      assert.deepEqual(find(term, 'selected'), [feature])
      assert.deepEqual(find(term, 'available'), [])
    }
  }
})

test('按一级菜单 ID 合并同级页面，保留深层路径和同名分组', () => {
  const tree = branches({
    ...data,
    menus: [
      { id: 10, parentId: 0, name: '基础资料' },
      { id: 11, parentId: 10, name: '客户', featureId: 1 },
      { id: 12, parentId: 10, name: '地区' },
      { id: 13, parentId: 12, name: '城市', featureId: 9 },
      { id: 14, parentId: 0, name: '基础资料', featureId: 3 }
    ]
  })
  const groups = menuGroups(tree)
  assert.deepEqual(
    groups.map((g) => g.id),
    [10, 14]
  )
  assert.deepEqual(
    groups[0].roots.map((r) => r.menu),
    ['客户', '地区 / 城市']
  )
  assert.deepEqual(
    matching(groups[0].roots, '', new Set(), 'all').map((f) => f.id),
    [1, 2, 9]
  )
})

test('角色授权按匹配项勾选页面及列表引用，保留其他授权', () => {
  const matches = matching(branches(data), 'customer.view', new Set(data.selected), 'all')
  const next = toggle(data, new Set(data.selected), matches, true)
  assert.deepEqual(changes(data, next, data.members), {
    version: 'a',
    add: [1, 2],
    remove: [],
    members: [],
    removeUsers: []
  })
})

test('匹配操作时父节点只作定位，取消勾选不影响其他操作', () => {
  const checked = new Set([1, 2, 3])
  const matches = matching(branches(data), '删除', checked, 'selected')
  const visible = filterBranches(branches(data), new Set(matches.map((f) => f.id)))
  assert.equal(visible[0].feature.id, 1)
  assert.equal(visible[0].children.length, 1)
  const next = toggle(data, checked, matches, false)
  assert.deepEqual([...next], [1, 2])
  assert.deepEqual([...toggle(data, next, [data.features[0]], false)], [2])
})

test('菜单组按当前勾选状态筛选，未关联菜单功能保留，批量添加不影响其他组', () => {
  const groups = menuGroups(branches(data))
  assert.deepEqual(
    groups.map((g) => g.title),
    ['客户管理', '未关联菜单']
  )
  const checked = new Set([1, 9])
  const available = matching(groups[0].roots, '', checked, 'available')
  assert.deepEqual(
    available.map((f) => f.id),
    [2, 3]
  )
  const next = toggle(data, checked, available, true)
  assert.equal(matching(groups[0].roots, '', next, 'available').length, 0)
  assert.equal(matching(groups[0].roots, '', next, 'selected').length, 3)
  assert.ok(next.has(9))
})

test('新增、编辑、删除联动菜单访问，列表引用可以单独调整', () => {
  for (const action of ['create', 'edit', 'update', 'delete']) {
    const op = { id: 4, parentId: 1, code: 'customer.' + action, name: action }
    const model = { ...data, features: [...data.features, op] }
    const granted = toggle(model, new Set([9]), [op], true)
    assert.deepEqual(granted, new Set([1, 2, 4, 9]))
    const noLookup = toggle(model, granted, [data.features[1]], false)
    assert.equal(toggle(model, noLookup, [data.features[2]], true).has(2), false)
  }
  assert.deepEqual(toggle(data, new Set(), [data.features[1]], true), new Set([2]))
  assert.deepEqual(
    matching(branches(data), '菜单访问', new Set(), 'all').map((f) => f.id),
    [1]
  )
})

test('取消菜单只提示仍勾选的下属操作，保留列表引用及其他菜单', () => {
  const checked = new Set([1, 2, 3, 9])
  const next = toggle(data, checked, [data.features[0]], false)
  const operations = remainingOperations(data, checked, next)
  assert.deepEqual(
    operations.map((f) => f.id),
    [3]
  )
  assert.deepEqual(next, new Set([2, 3, 9]))
  const revoked = toggle(data, next, operations, false)
  assert.deepEqual(revoked, new Set([2, 9]))
  assert.deepEqual(remainingOperations(data, checked, revoked), [])
  assert.deepEqual(checked, new Set([1, 2, 3, 9]))
})

test('有效期编辑、成员移除和新授权分别计算', () => {
  const other = { userId: 8, begDate: null, endDate: null }
  const member = { ...data.members[0], endDate: '2030-01-01' }
  assert.deepEqual(changes(data, new Set(data.selected), [member, other]).members, [member, other])
  assert.deepEqual(changes(data, new Set(), []).removeUsers, [7])
})
