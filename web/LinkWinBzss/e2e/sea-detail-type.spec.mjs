import { test, expect } from '@playwright/test'

test('业务子类决定编辑和审核明细，隐藏的行不参与保存', async ({ page }) => {
  test.setTimeout(120_000)
  const ready = expect.configure({ timeout: 25_000 })
  const ok = (r, data) => r.fulfill({ json: { code: 0, data } })
  const types = [
    { Id: 1, Code: 'BOX', DetailType: 1, DisplayName: '整柜' },
    { Id: 2, Code: 'GZC', DetailType: 2, DisplayName: '滚装船' },
    { Id: 3, Code: 'ALL', DetailType: 3, DisplayName: '两种明细' }
  ]
  await page.route('**/base/api/auth/**', (r) =>
    ok(
      r,
      r.request().url().includes('menus')
        ? []
        : { userName: 'test', nickName: '测试', token: 'mock', expiresIn: 3600 }
    )
  )
  await page.route('**/base/api/basc/option/**', (r) => ok(r, { items: [], total: 0 }))
  await page.route('**/base/api/basc/currency**', (r) => ok(r, { items: [], total: 0 }))
  const writes = []
  await page.route('**/bzss/api/order/sea-order/**', (r) => {
    const name = r.request().url().split('/').at(-1)
    if (name === 'options')
      return ok(r, {
        types,
        canApprove: true,
        customers: [],
        custAgents: [],
        products: [],
        suppliers: [],
        fees: [],
        consignees: [],
        carriers: [],
        ports: [],
        statuses: []
      })
    if (name === 'search')
      return ok(r, { items: [], total: 0, primary: [], counts: [], stages: [] })
    if (r.request().method() === 'POST') {
      writes.push(r.request().postDataJSON())
      return ok(r, 1)
    }
    const id = Number(name)
    return ok(r, {
      header: {
        Id: id,
        Status1i: page.url().includes('review') ? 2 : 1,
        Status2i: 10,
        OrderNo: 'HY00' + id,
        ServTypeId: id,
        DetailType: id,
        RowVer: 'v1'
      },
      boxes: id === 2 ? [] : [{ Id: 12, ContainerNo: 'BOX01', RowVer: 'b1' }],
      goods: [{ Id: 99, GoodsName: '商品名称样例', Currency: 'SAR' }],
      files: [],
      events: [],
      costs: [],
      documents: [],
      fees: [],
      parts: [],
      invoice: { InvoiceNo: 'INV100', TtlAmount: 210 },
      bill: { WaybillNo: 'BL101', Vessel: 'SEA ONE' }
    })
  })
  const boxes = page.getByRole('button', { name: /货柜明细/ })
  const goods = page.getByRole('button', { name: /商品明细/ })
  await page.goto('/order/sea-order?edit=1')
  await ready(boxes).toBeVisible()
  await expect(goods).toHaveCount(0)
  await page.getByRole('button', { name: '保存修改' }).click()
  await expect.poll(() => writes.length).toBe(1)
  expect(writes[0]).toMatchObject({ goods: [], removedGoods: [] })
  await page.goto('/order/sea-order?edit=2')
  await goods.click()
  await expect(boxes).toHaveCount(0)
  await expect(page.getByLabel('货柜', { exact: true })).toHaveCount(0)
  await page.goto('/order/sea-order?edit=3')
  await ready(goods).toBeVisible()
  await expect(boxes).toBeVisible()
  for (const id of [1, 2]) {
    await page.goto('/order/sea-order?review=' + id)
    await ready(page.getByRole('tab', { name: /订单附件/ })).toHaveCount(1)
    await expect(page.getByRole('tab', { name: /商品/ })).toHaveCount(id === 1 ? 0 : 1)
    await expect(page.getByRole('tab', { name: /货柜/ })).toHaveCount(id === 1 ? 1 : 0)
    await page.getByRole('tab', { name: '订单信息' }).click()
    await expect(page.getByRole('heading', { name: '委托信息' })).toBeVisible()
    await page.getByRole('tab', { name: '提单信息' }).click()
    await expect(page.getByText('SEA ONE')).toBeVisible()
    await page.getByRole('tab', { name: '发票信息' }).evaluate((el) => el.click())
    await expect(page.getByText('INV100')).toBeVisible()
  }
})
