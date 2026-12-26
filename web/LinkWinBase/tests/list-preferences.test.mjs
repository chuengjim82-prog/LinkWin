import assert from 'node:assert/strict'
import { after, beforeEach, test } from 'node:test'
import {
  readColumnLayout,
  writeColumnLayout,
  readHiddenColumns,
  writeHiddenColumns,
  readPageSize,
  writePageSize
} from '../../shared/hooks/listPreferencesStore.ts'

const storage = new Map()
const originalStorage = globalThis.localStorage
const originalDocument = globalThis.document

globalThis.localStorage = {
  getItem: (key) => (storage.has(key) ? storage.get(key) : null),
  setItem: (key, value) => {
    storage.set(key, String(value))
  },
  removeItem: (key) => {
    storage.delete(key)
  },
  clear: () => storage.clear(),
  key: (index) => [...storage.keys()][index] ?? null,
  get length() {
    return storage.size
  }
}
globalThis.document = { body: { dataset: {} } }

after(() => {
  globalThis.localStorage = originalStorage
  globalThis.document = originalDocument
})

beforeEach(() => {
  storage.clear()
  globalThis.document.body.dataset = {}
})

test('按应用和资源键读写隐藏列，清空全部时移除存储项', () => {
  assert.deepEqual(readHiddenColumns('/auth/users'), [])
  writeHiddenColumns('/auth/users', ['remark', 'email'])
  assert.deepEqual(readHiddenColumns('/auth/users'), ['remark', 'email'])

  globalThis.document.body.dataset = { app: 'bzss' }
  assert.deepEqual(readHiddenColumns('/auth/users'), [])
  writeHiddenColumns('/auth/users', ['code'])
  assert.deepEqual(readHiddenColumns('/auth/users'), ['code'])

  writeHiddenColumns('/auth/users', [])
  assert.equal(storage.has('linkwin-list-columns:bzss:/auth/users'), false)
})

test('按资源键读写每页条数并过滤非法值', () => {
  assert.equal(readPageSize('/base/currency'), 20)
  writePageSize('/base/currency', 50)
  assert.equal(readPageSize('/base/currency'), 50)
  writePageSize('/base/currency', 100)
  assert.equal(readPageSize('/base/currency'), 100)

  // 非法值不覆盖既有配置
  writePageSize('/base/currency', 3)
  assert.equal(readPageSize('/base/currency'), 100)

  storage.set('linkwin-list-pagesize:base:/base/currency', 'not-a-number')
  assert.equal(readPageSize('/base/currency'), 20)
  storage.set('linkwin-list-columns:base:/base/currency', '{bad json')
  assert.deepEqual(readHiddenColumns('/base/currency'), [])
})

test('列宽和顺序按应用与资源隔离，清理重复键和越界宽度', () => {
  writeColumnLayout('currencies', {
    order: ['remark', 'code', 'remark'],
    widths: { remark: 315, code: 0, id: 5000 }
  })
  const view = readColumnLayout('currencies')
  assert.deepEqual(view.order, ['remark', 'code'])
  assert.deepEqual({ ...view.widths }, { remark: 315 })
  assert.deepEqual(readColumnLayout('other').order, [])
  globalThis.document.body.dataset.app = 'bzss'
  assert.deepEqual(readColumnLayout('currencies').order, [])
  globalThis.document.body.dataset.app = 'base'
  writeColumnLayout('currencies', { order: [], widths: {} })
  assert.equal(storage.has('linkwin-list-layout:base:currencies'), false)
})
