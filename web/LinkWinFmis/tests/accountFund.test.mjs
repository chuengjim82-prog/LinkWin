import test from 'node:test'
import assert from 'node:assert/strict'
import { choicesFor, accountPayload } from '../src/types/Base/AccountFund.ts'
test('账户类型和审核模式按类别分开并提交数字编码', () => {
  const options = [
    { kind: 'FundAcctType', code: '4', label: '员工备用金' },
    { kind: 'FundAprvType', code: '2', label: '无需登录' }
  ]
  assert.deepEqual(choicesFor(options, 'accountType'), [{ value: 4, label: '员工备用金' }])
  assert.deepEqual(choicesFor(options, 'approveType'), [{ value: 2, label: '无需登录' }])
})

test('新增保留大额字符串和日历日期，修改只传原行版本与可编辑资料', () => {
  const values = {
    statusi: 1,
    companyId: 8,
    openDate: '2027-01-02',
    openAmount: '999999999999999999.99'
  }
  assert.deepEqual(accountPayload(null, values), values)
  const update = JSON.parse(JSON.stringify(accountPayload({ rowVer: 'AAAAAAAAB+U=' }, values)))
  assert.deepEqual(update, {
    statusi: 1,
    companyId: 8,
    openDate: '2027-01-02',
    rowVer: 'AAAAAAAAB+U='
  })
  assert.deepEqual(choicesFor([{ kind: 'company', code: '8', label: '公司' }], 'companyId'), [
    { value: 8, label: '公司' }
  ])
})
