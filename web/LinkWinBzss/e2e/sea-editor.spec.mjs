import { test, expect } from '@playwright/test'

test('整单编辑保留输入、新柜分配、失败重试和二级待确认权限', async ({ page }) => {
  await page.route('**/base/api/auth/**', (r) =>
    r.fulfill({
      json: {
        code: 0,
        data: r.request().url().includes('menus')
          ? []
          : { userName: 'test', nickName: '测试', token: 'mock', expiresIn: 3600 }
      }
    })
  )
  const requests = []
  let status = 10
  await page.route('**/bzss/api/sea-orders/**', (r) => {
    const route = r.request().url().split('/').at(-1)
    let data
    if (route === 'options')
      data = {
        customers: [{ Id: 1, NameCn: '示例客户' }],
        types: [{ Id: 2, NameCn: '集装箱', Code: 'JZX' }],
        products: [{ Id: 3, NameCn: '清关', Parts: 'HYCG', IsSale: true, IsActived: true }],
        statuses: [
          {
            StatusLevel: 1,
            ObjectType: 1,
            Statusi: 10,
            DisplayName: '待确认',
            IsActived: true,
            IsVisibled: true
          },
          {
            StatusLevel: 2,
            ObjectType: 1,
            Statusi: 0,
            DisplayName: '待确认',
            Parts: 'HYCG',
            IsActived: true,
            IsVisibled: true
          }
        ],
        ports: [],
        consignees: [],
        fees: [],
        suppliers: []
      }
    else if (route === 'search')
      data = {
        items: [{ OrderId: 6, OrderNo: 'HY001', OrderStatus: status, OrderStage: 0 }],
        total: 1,
        primary: [],
        counts: [],
        stages: []
      }
    else if (route === 'save') {
      requests.push(r.request().postDataJSON())
      if (requests.length === 1)
        return r.fulfill({ json: { code: 500, message: '保存失败，请重试' } })
      data = 6
    } else
      data = {
        header: {
          Id: 6,
          OrderNo: 'HY001',
          Statusi: status,
          Status1: 0,
          RowVer: 'v1',
          OrderDate: '2026-12-19',
          CustomerId: 1,
          CsRefNo: 'REF-001',
          ServTypeId: 2,
          ServNameId: 3
        },
        bill: null,
        invoice: null,
        boxes: [],
        goods: [],
        parts: [],
        events: [],
        files: [],
        costs: [],
        documents: [],
        fees: []
      }
    return r.fulfill({ json: { code: 0, data } })
  })
  const click = (name) => page.getByRole('button', { name, exact: true }).click()
  const dialog = page.getByRole('dialog')
  await page.goto('/sea-orders')
  await click('编辑')
  const reference = page.getByLabel('客户参考号', { exact: true })
  await expect(reference).toHaveValue('REF-001')
  await reference.fill('REF-002')
  await click('提单信息')
  await page.getByLabel('提单号', { exact: true }).fill('BL-123')
  await click('商业发票')
  await page.getByLabel('发票号', { exact: true }).fill('INV-123')
  await page.getByLabel('币种', { exact: true }).fill('usd')
  await click('货柜明细')
  await click('新增货柜')
  await dialog.getByLabel('柜号', { exact: true }).fill('TEMP01')
  await dialog.getByRole('button', { name: '返回', exact: true }).click()
  await click('商品明细')
  await click('新增商品')
  await dialog.getByLabel('商品名称', { exact: true }).fill('杯子')
  await dialog.locator('.ant-select').first().click()
  await page.locator('.ant-select-item-option-content').filter({ hasText: 'TEMP01' }).click()
  await dialog.getByLabel('单价', { exact: true }).fill('15')
  await click('完成')
  await click('提单信息')
  await expect(page.getByLabel('提单号', { exact: true })).toHaveValue('BL-123')
  await click('保存修改')
  await expect(page.getByText('保存失败，请重试')).toBeVisible()
  await click('保存修改')
  await expect(dialog).toBeVisible()
  expect(requests).toHaveLength(2)
  expect(requests[1]).toEqual(requests[0])
  expect(requests[1]).toMatchObject({
    orderId: 6,
    rowVer: 'v1',
    values: { CsRefNo: 'REF-002' },
    bill: { WaybillNo: 'BL-123' },
    invoice: { InvoiceNo: 'INV-123', Currency: 'USD' },
    boxes: [{ key: -1, values: { ContainerNo: 'TEMP01' } }],
    goods: [{ boxKey: -1, values: { GoodsName: '杯子', Amount: 15, Currency: 'USD' } }]
  })
  status = 30
  await page.goto('/sea-orders?edit=6')
  await expect(page.getByLabel('客户参考号', { exact: true })).toBeDisabled()
  await click('提单信息')
  await page.getByLabel('提单号', { exact: true }).fill('BL-234')
  await click('保存修改')
  await expect(dialog).toBeVisible()
  expect(requests.at(-1).values).toEqual({})
})
