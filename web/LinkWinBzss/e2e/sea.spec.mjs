import { test, expect } from '@playwright/test'
test('海运订单和货柜状态独立筛选，操作仅提交选中柜', async ({ page }) => {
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
  let searches = 0
  const order = {
    OrderId: 6,
    OrderNo: 'HY001',
    OrderStatus: 30,
    OrderStage: 50,
    CustomerName: '测试客户',
    ContainerCount: 3,
    ReleasedCount: 2,
    SignedCount: 2,
    PendingReturnCount: 1
  }
  const boxes = [100, 25, 80].map((Statusi, i) => ({
    Statusi,
    Id: i + 1,
    ContainerNo: 'BOX-' + (i + 1),
    RowVer: 'box' + i
  }))
  let query, command
  await page.route('**/bzss/api/sea-orders/**', (r) => {
    const path = r.request().url().split('/').at(-1)
    let data
    if (path === 'options')
      data = {
        customers: [{ Id: 1, NameCn: '测试客户' }],
        types: [{ Id: 2, NameCn: '集装箱' }],
        ports: [],
        products: [{ Id: 3, NameCn: '清关产品', Parts: 'HYCG', IsSale: true, IsActived: true }],
        consignees: [],
        suppliers: [],
        fees: [],
        canApprove: true
      }
    else if (path === 'search') {
      searches++
      query = r.request().postDataJSON()
      const items =
        query.scope === 'container' || query.scope === 'history'
          ? boxes
              .filter((b) =>
                query.scope === 'history'
                  ? query.code === 70 && b.Statusi !== 25
                  : b.Statusi === query.code
              )
              .map((b) => ({ ...order, ...b, ContainerId: b.Id, ContainerStatus: b.Statusi }))
          : [order]
      data = {
        primary: [{ Code: 30, Qty: 1 }],
        stages: [{ Code: 50, Qty: 1 }],
        counts: boxes.map((b) => ({ Code: b.Statusi, Qty: 1 })),
        history: { Signed: 2, Returned: 0 },
        items,
        total: items.length
      }
    } else if (path === 'command') {
      command = r.request().postDataJSON()
      data = 6
    } else
      data = {
        header: { ...order, Id: 6, Statusi: 30, Status1: 50, RowVer: 'ver' },
        bill: { WaybillNo: 'BL01' },
        parts: [{ Code: 'HYPS' }],
        boxes,
        goods: [],
        documents: [],
        fees: [],
        files: [],
        costs: [],
        events: []
      }
    return r.fulfill({ json: { code: 0, data } })
  })
  await page.goto('/sea-orders')
  await expect(page.getByText('2 / 3')).toBeVisible()
  const initialSearches = searches
  await page.getByRole('button', { name: '新增海运订单' }).click()
  await expect(page).toHaveURL(/\/sea-orders\/new$/)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.getByRole('button', { name: '返回列表' }).click()
  await expect(page).toHaveURL(/\/sea-orders$/)
  await expect(page.getByText('2 / 3')).toBeVisible()
  expect(searches).toBe(initialSearches)
  await page.getByRole('button', { name: '新增海运订单' }).click()
  const save = page.getByRole('button', { name: '保存草稿' })
  await save.click()
  await expect(page.getByText('请填写客户', { exact: true })).toBeVisible()
  for (const [index, name] of ['测试客户', '集装箱', '清关产品'].entries()) {
    await page.locator('main .ant-select').nth(index).click()
    await page.locator('.ant-select-item-option-content').filter({ hasText: name }).click()
  }
  await save.click()
  await expect(page).toHaveURL(/\/sea-orders$/)
  expect(command).toMatchObject({
    action: 'create',
    values: { CustomerId: 1, ServTypeId: 2, ServNameId: 3 }
  })
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('group', { name: '一级状态' }).getByRole('button')).toHaveText([
    '全部1',
    '待确认0',
    '待审批0',
    '已确认1',
    '已退回0',
    '已完成0'
  ])
  const secondary = page.getByRole('group', { name: '二级状态' })
  await expect(secondary.getByRole('button')).toHaveText([
    '全部1',
    '待预报0',
    '资料待审核0',
    '待申报0',
    '清关中0',
    '查验中0',
    '已放行0',
    '已预约0',
    '派送中0',
    '已签收2',
    '待还柜1',
    '已还柜0'
  ])
  await secondary.getByText('已签收').click()
  await expect(page.getByText('BOX-1')).toBeVisible()
  await expect(page.getByText('BOX-3')).toBeVisible()
  await expect(page.getByText('BOX-2')).toHaveCount(0)
  await secondary.getByText('已还柜').click()
  await expect(page.getByText('BOX-3')).toHaveCount(0)
  expect(query).toMatchObject({ scope: 'history', code: 90 })
  await page.getByRole('button', { name: /已确认/ }).click()
  await expect(page.getByText('2 / 3')).toBeVisible()
  expect(query.scope).toBe('all')
  await page.getByRole('button', { name: /^待还柜\s*1$/ }).click()
  await expect(page.getByText('BOX-3')).toBeVisible()
  expect(query).toMatchObject({ scope: 'container', code: 80, status: 30 })
  await page.getByText('处理此柜').click()
  await page.getByRole('button', { name: '还柜预约' }).click()
  await page.locator('.ant-modal input').first().fill('2026-12-20 15:00')
  await page.keyboard.press('Enter')
  await page.locator('.ant-modal .ant-btn-primary').click()
  await expect
    .poll(() => command)
    .toMatchObject({
      action: 'returnBook',
      orderId: 6,
      containerId: 3,
      rowVer: 'ver',
      containerVersion: 'box2'
    })
})
