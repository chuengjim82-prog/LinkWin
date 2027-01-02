import test from 'node:test'
import assert from 'node:assert/strict'
import { readBankCsv, fields, pages } from '../src/types/Fins/Desk.ts'
const head = 'externalId,businessDate,postingDate,amount,balance,evidence\n'
test('保留编号、引号、逗号、原币金额精度和未分配交易号', () => {
  const rows = readBankCsv(
    '\ufeff' +
      head +
      '001,2027-01-01,2027-01-02,123456789012345678.11,,"A, ""quoted"""\r\n,2027-01-01,2027-01-01,-0.01,0,عميل'
  )
  assert.equal(rows[0].amount, '123456789012345678.11')
  assert.equal(rows[0].externalId, '001')
  assert.equal(rows[0].evidence, 'A, "quoted"')
  assert.equal(rows[1].externalId, null)
  assert.equal(rows[1].evidence, 'عميل')
})
test('拒绝缺列、超精度、无效金额及破损 CSV', () => {
  for (const input of [
    'amount\n5',
    head,
    head + 'a,2027-01-01,2027-01-01,1.001,1,a',
    head + 'a,2027-01-01,2027-01-01,1,2,"a'
  ])
    assert.throws(() => readBankCsv(input))
})
test('工作台只读，互抵双入口，审批与执行独立', () => {
  assert.deepEqual(pages.Desk, [])
  for (const key of ['RecWriteOff', 'PayWriteOff']) assert.ok(pages[key].includes('Offset'))
  for (const key of ['Approve', 'Pay']) assert.ok(pages.Payment.includes(key))
  for (const action of Object.values(pages).flat()) assert.ok(fields[action]?.length)
})
