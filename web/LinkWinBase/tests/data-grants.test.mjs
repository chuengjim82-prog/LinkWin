import test from 'node:test'
import assert from 'node:assert/strict'
import {
  resourceTree,
  resourceIds,
  selectResources,
  selections
} from '../src/pages/Auth/DataRolePage/resourceSelection.ts'

const data = {
  directories: [
    { value: 1, parentId: 0, label: '客户资料' },
    { value: 2, parentId: 1, label: '华南' }
  ],
  resources: [
    { value: 3, parentId: 2, label: '深圳' },
    { value: 4, parentId: 1, label: '北京' },
    { value: 5, parentId: 0, label: '供应商' }
  ]
}
test('目录只负责分组，搜索目录能找到所有下属资源', () => {
  assert.deepEqual(resourceIds(resourceTree(data)), [3, 4, 5])
  assert.deepEqual(resourceIds(resourceTree(data, '客户')), [3, 4])
  assert.deepEqual(resourceIds(resourceTree(data, '深圳')), [3])
  assert.deepEqual(resourceIds(resourceTree(data, '未知')), [])
})
test('勾选与取消搜索结果不改变隐藏项', () => {
  assert.deepEqual(selectResources([3, 5], [3, 4], true), [3, 5, 4])
  assert.deepEqual(selectResources([3, 4, 5], [3, 4], false), [5])
})
test('只替换同一资源、同一范围类型的规则，其他范围不参与修改', () => {
  const rules = [
    { id: 7, dataInfoId: 3, scopeType: 6 },
    { id: 8, dataInfoId: 3, scopeType: 5 },
    { id: 9, dataInfoId: 4, scopeType: 1 }
  ]
  assert.deepEqual(selections([3, 4], 6, rules), [
    { dataInfoId: 3, expectedRuleId: 7 },
    { dataInfoId: 4, expectedRuleId: 0 }
  ])
})
