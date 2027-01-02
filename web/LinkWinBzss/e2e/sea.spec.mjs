import { test, expect } from '@playwright/test'
import { mockCostOptions } from './seaCostOptions.mjs'

test('旧接口缺少状态时支持重试，待办跟随服务组成和子类', async ({ page }) => {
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
  let upgraded = false
  const common = { IsActived: true, IsVisibled: true, StatusLevel: 2, ObjectType: 1, Statusi: 30 }
  const statuses = [
    { ...common, StatusLevel: 1, Statusi: 10, DisplayName: '待确认' },
    { ...common, StatusLevel: 1, DisplayName: '执行中' },
    { ...common, DisplayName: '清关中', Parts: 'HYCG' },
    { ...common, DisplayName: '待提柜', ObjectType: 2, ServTypeId: 1, Parts: 'HYCG, HYPS' },
    { ...common, DisplayName: '出派中', Statusi: 60, ObjectType: 2, ServTypeId: 1, Parts: 'HYPS' },
    {
      ...common,
      DisplayName: '已还柜',
      Statusi: 90,
      ServTypeId: 1,
      ObjectType: 2,
      IsFinished: true,
      Parts: 'HYPS'
    }
  ]
  let query
  await page.route('**/bzss/api/order/sea-order/**', (r) => {
    if (r.request().url().endsWith('/options')) {
      const data = {
        customers: [],
        ports: [],
        fees: [],
        suppliers: [],
        consignees: [],
        types: [
          { Id: 1, DisplayName: '集装箱' },
          { Id: 2, DisplayName: '散装船' }
        ],
        products: [
          { Id: 1, DisplayName: '仅清关', Parts: 'HYCG' },
          { Id: 2, DisplayName: '清关派送', Parts: 'HYCG,HYPS' }
        ]
      }
      if (upgraded) data.statuses = statuses
      return r.fulfill({ json: { code: 0, data } })
    }
    query = r.request().postDataJSON()
    return r.fulfill({
      json: {
        code: 0,
        data: { primary: [{ Code: 10, Qty: 1 }], stages: [], counts: [], total: 0, items: [] }
      }
    })
  })
  await page.goto('/order/sea-order')
  await expect(page.getByText(/接口未返回订单状态/)).toBeVisible()
  upgraded = true
  await page.getByRole('button', { name: '重新加载' }).click()
  const primary = page.getByRole('group', { name: '一级状态' })
  const secondary = page.getByRole('group', { name: '二级状态' })
  const tasks = secondary.getByRole('button')
  await expect(primary.getByRole('button')).toHaveText(['全部1', '待确认1', '执行中'])
  await expect(tasks).toHaveText(['全部1', '清关中', '待提柜', '出派中', '已还柜'])
  await primary.getByText('待确认').click()
  await expect(tasks).toHaveText(['全部1'])
  await primary.getByText('全部').click()
  await secondary.getByText('清关中').click()
  await expect.poll(() => query).toMatchObject({ scope: 'order', code: 30 })
  await secondary.getByText('待提柜').click()
  await expect.poll(() => query).toMatchObject({ scope: 'container', code: 30 })
  await page.getByRole('button', { name: '展开筛选' }).click()
  async function filter(key, name) {
    await page.locator('main form .ant-select').nth(key).click()
    await page.locator('.ant-select-item-option-content:visible').filter({ hasText: name }).click()
    await page.locator('[data-action=query]').click()
  }
  await filter(3, '仅清关')
  await expect(tasks).toHaveText(['全部1', '清关中', '待提柜'])
  await expect.poll(() => query.scope).toBe('all')
  await filter(3, '清关派送')
  await expect(tasks).toHaveText(['全部1', '清关中', '待提柜', '出派中', '已还柜'])
  await filter(2, '散装船')
  await expect(tasks).toHaveText(['全部1', '清关中'])
  await expect(page.getByRole('alert')).toHaveCount(0)
})
test('海运订单和货柜状态独立筛选，操作仅提交选中柜', async ({ page }) => {
  await mockCostOptions(page)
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
  const boxes = [100, 20, 60].map((Status2i, i) => ({
    Status2i,
    Id: i + 1,
    ContainerNo: 'BOX-' + (i + 1),
    RowVer: 'box' + i
  }))
  let query, command
  let createAttempt
  let optionsRequests = 0
  await page.route('**/bzss/api/order/sea-order/**', (r) => {
    const path = r.request().url().split('/').at(-1)
    let data
    if (path === 'options')
      data = {
        customers: [{ Id: 1, NameCn: '测试客户' }],
        types: [{ Id: 2, NameCn: '集装箱' }],
        ports: [],
        custAgents: ++optionsRequests === 1 ? [] : [{ Id: 9, Code: 'AG', NameCn: '测试代理' }],
        products: [{ Id: 3, NameCn: '清关产品', Parts: 'HYCG', IsSale: true, IsActived: true }],
        consignees: [],
        suppliers: [],
        fees: [],
        statuses: [
          ...['待确认', '待审核', '执行中', '已完成', '已退回'].map((DisplayName, i) => ({
            DisplayName,
            StatusLevel: 1,
            ObjectType: 1,
            Statusi: [10, 20, 30, 90, 99][i]
          })),
          ...[
            '待确认',
            '待审核',
            '待申报',
            '清关中',
            '查验中',
            '待提柜',
            '暂存中',
            '出派中',
            '已完成',
            '已签收',
            '已还柜',
            '已退回'
          ].map((DisplayName, i) => ({
            DisplayName,
            StatusLevel: 2,
            ObjectType: [4, 5, 6, 7, 9, 10].includes(i) ? 2 : 1,
            Statusi: [0, 10, 20, 30, 20, 30, 55, 60, 90, 70, 90, 99][i],
            Parts: [6, 7, 9, 10].includes(i) ? 'HYPS' : 'HYCG'
          }))
        ].map((s) => ({
          ...s,
          IsActived: true,
          IsVisibled: true,
          IsFinished: ['已完成', '已退回', '已签收', '已还柜'].includes(s.DisplayName)
        })),
        canApprove: true
      }
    else if (path === 'search') {
      searches++
      query = r.request().postDataJSON()
      const items =
        query.scope === 'container'
          ? boxes
              .filter((b) => b.Status2i === query.code)
              .map((b) => ({ ...order, ...b, ContainerId: b.Id, ContainerStatus: b.Status2i }))
          : [order]
      data = {
        primary: [{ Code: 30, Qty: 1 }],
        stages: [{ Code: 50, Qty: 1 }],
        counts: boxes.map((b) => ({ Code: b.Status2i, Qty: 1 })),
        items,
        total: items.length
      }
    } else if (path === 'save') {
      command = r.request().postDataJSON()
      if (!createAttempt) {
        createAttempt = command
        return r.fulfill({ json: { code: 500, message: '新增失败，请重试' } })
      }
      data = 7
    } else if (path === '7') {
      data = {
        header: {
          ...createAttempt.values,
          Id: 7,
          OrderNo: 'HY002',
          Status1i: 10,
          Status2i: 0,
          RowVer: 'v1'
        },
        parts: [{ Code: 'HYCG' }],
        boxes: [],
        goods: [],
        documents: [],
        fees: [],
        files: [],
        costs: [],
        events: []
      }
    } else if (path === 'command') {
      command = r.request().postDataJSON()
      data = 6
    } else
      data = {
        header: { ...order, Id: 6, Status1i: 30, Status2i: 50, RowVer: 'ver' },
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
  await page.goto('/order/sea-order')
  await expect(page.getByText('2 / 3')).toBeVisible({ timeout: 20000 })
  const mobile = page.viewportSize().width < 768
  const list = page.locator(mobile ? 'main article[data-row-key="6"]' : 'main .ant-table-container')
  await expect(list).toBeVisible()
  if (mobile) {
    await expect(page.getByRole('table')).toHaveCount(0)
    await expect(list.getByText('HY001')).toBeVisible()
    await expect(list.getByText('测试客户')).toBeVisible()
    await list.getByText('更多').click()
    await expect(list.getByText('待还柜')).toBeVisible()
  } else {
    await expect(page.getByRole('columnheader').first()).toHaveText('ID')
    await expect(page.locator('main tr[data-row-key="6"] td').first()).toHaveText('6')
    const panel = await page.getByRole('region', { name: '海运订单查询' }).boundingBox()
    const grid = await list.boundingBox()
    const workspace = await page.getByRole('main').boundingBox()
    expect(grid.x).toBeCloseTo(workspace.x, 0)
    expect(grid.width).toBeCloseTo(workspace.width, 0)
    expect(panel.x - grid.x).toBeCloseTo(12, 0)
    expect(grid.width - panel.width).toBeCloseTo(24, 0)
    const pagination = await page.locator('main .ant-pagination').boundingBox()
    expect(pagination.x).toBeGreaterThan(grid.x)
    expect(pagination.x + pagination.width).toBeLessThan(grid.x + grid.width)
  }
  const initialSearches = searches
  await page.getByRole('button', { name: '新增海运订单' }).click()
  await expect(page).toHaveURL(/\/order\/sea-order\/new$/)
  const drawer = page.getByRole('dialog', { name: '新增海运订单' })
  await expect(drawer).toBeVisible()
  const fields = drawer.locator('.ant-form-item')
  await expect(fields).toHaveCount(6)
  const rows = await fields.evaluateAll((items) =>
    items.map((item) => item.getBoundingClientRect().top)
  )
  expect(new Set(rows).size).toBe(6)
  await expect(drawer.getByText('提单信息')).toHaveCount(0)
  await expect(list).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page).toHaveURL(/\/order\/sea-order$/)
  await expect(page.getByText('2 / 3')).toBeVisible()
  expect(searches).toBe(initialSearches)
  await page.getByRole('button', { name: '新增海运订单' }).click()
  const save = page.getByRole('button', { name: '保存订单' })
  await expect(drawer.getByRole('button', { name: '提交审核' })).toHaveCount(0)
  await save.click()
  await expect(page.getByText('请填写客户', { exact: true })).toBeVisible()
  for (const [index, name] of ['测试客户', '集装箱', '清关产品', '测试代理'].entries()) {
    if (name === '集装箱') {
      await save.click()
      await expect(drawer.getByText('请选择业务子类')).toBeVisible()
    }
    if (name === '测试代理') {
      await save.click()
      await expect(drawer.getByText('请填写清关代理')).toBeVisible()
    }
    await drawer.locator('.ant-select').nth(index).click()
    await page.locator('.ant-select-item-option-content').filter({ hasText: name }).click()
  }
  await save.click()
  await expect(drawer.getByText('新增失败，请重试')).toBeVisible()
  await expect(page).toHaveURL(/\/order\/sea-order\/new$/)
  await expect(drawer).toContainText('测试客户')
  await save.click()
  await expect(page).toHaveURL(/\/order\/sea-order\?edit=7$/)
  expect(command).toEqual(createAttempt)
  expect(command).toMatchObject({
    orderId: 0,
    values: { CustomerId: 1, ServTypeId: 2, ServNameId: 3, CustAgentId: 9 },
    bill: null,
    invoice: null,
    boxes: [],
    goods: []
  })
  await expect(drawer).toHaveCount(0)
  await expect(page.getByRole('group', { name: '订单资料' })).toBeVisible()
  await expect(page.getByText('HY002', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: '保存修改' })).toBeVisible()
  await expect(page.getByRole('button', { name: '提交审核' })).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.getByRole('button', { name: '返回列表' }).click()
  await expect(page).toHaveURL(/\/order\/sea-order$/)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('group', { name: '一级状态' }).getByRole('button')).toHaveText([
    '全部1',
    '待确认',
    '待审核',
    '执行中1',
    '已完成',
    '已退回'
  ])
  const secondary = page.getByRole('group', { name: '二级状态' })
  if (page.viewportSize().width >= 1200) {
    const primary = page.getByRole('group', { name: '一级状态' })
    const search = page.locator('main form').first()
    const beforeResize = searches
    for (const width of [1091, 1440, 1920, 2560, 1091]) {
      await page.setViewportSize({ width, height: 900 })
      const upper = await primary.boundingBox()
      const lower = await secondary.boundingBox()
      const fields = await search.boundingBox()
      const add = await search.getByRole('button', { name: '新增海运订单' }).boundingBox()
      const reset = await search.getByRole('button', { name: '重置' }).boundingBox()
      const expand = await search.getByRole('button', { name: '展开筛选' }).boundingBox()
      if (width === 1091) {
        expect(upper.y + upper.height).toBeLessThanOrEqual(lower.y)
        expect(upper.width).toBeCloseTo(fields.width, 0)
        expect(lower.width).toBeCloseTo(fields.width, 0)
      } else {
        expect(upper.y + upper.height / 2).toBeCloseTo(lower.y + lower.height / 2, 0)
        expect(upper.x + upper.width).toBeLessThan(lower.x)
        expect(lower.x + lower.width).toBeCloseTo(fields.x + fields.width, 0)
      }
      for (const group of [primary, secondary]) {
        expect(await group.evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0)
      }
      expect(lower.y + lower.height).toBeLessThanOrEqual(fields.y)
      expect(add.x).toBeGreaterThan(reset.x + reset.width)
      expect(add.x + add.width).toBeLessThan(expand.x)
      expect(add.y).toBeCloseTo(reset.y, 0)
      expect(fields.height).toBeLessThanOrEqual(40)
    }
    expect(searches).toBe(beforeResize)
  }
  const tabs = secondary.getByRole('button')
  const firstTab = await tabs.first().boundingBox()
  const lastTab = await tabs.last().boundingBox()
  expect(lastTab.y).toBeCloseTo(firstTab.y, 0)
  if (!mobile) await expect(tabs.last()).toBeInViewport({ ratio: 1 })
  await expect(secondary.getByRole('button')).toHaveText([
    '全部1',
    '待确认',
    '待审核',
    '待申报',
    '清关中',
    '查验中1',
    '待提柜',
    '暂存中',
    '出派中1',
    '已完成',
    '已签收',
    '已还柜',
    '已退回'
  ])
  const management = page.getByRole('group', { name: '一级状态' })
  for (const [name, children] of [
    ['待确认', ['待确认']],
    ['待审核', ['待审核']],
    ['已完成', ['已完成', '已签收', '已还柜']],
    ['已退回', ['已退回']]
  ]) {
    await management.getByText(name, { exact: true }).click()
    await expect(tabs).toHaveText(['全部', ...children])
    if (!mobile) {
      const upper = await management.boundingBox()
      const lower = await secondary.boundingBox()
      expect(upper.y + upper.height / 2).toBeCloseTo(lower.y + lower.height / 2, 0)
    }
  }
  await management.getByText('全部').click()
  await secondary.getByText('待确认', { exact: true }).click()
  await expect.poll(() => query).toMatchObject({ scope: 'order', code: 0 })
  await secondary.getByText('查验中').click()
  await expect(page.getByText('BOX-2')).toBeVisible()
  await expect(page.getByText('BOX-1')).toHaveCount(0)
  await expect(page.getByText('BOX-3')).toHaveCount(0)
  expect(query).toMatchObject({ scope: 'container', code: 20 })
  await page.getByRole('button', { name: /执行中/ }).click()
  await expect(page.getByText('2 / 3')).toBeVisible()
  expect(query.scope).toBe('all')
  await secondary.getByText('出派中').click()
  await expect(page.getByText('BOX-3')).toBeVisible()
  expect(query).toMatchObject({ scope: 'container', code: 60, status: 30 })
  await expect(page.getByRole('button', { name: '详情', exact: true })).toBeVisible()
  await page.getByRole('button', { name: /处理此柜/ }).click()
  await page.getByRole('button', { name: '登记到达' }).click()
  await page.locator('.ant-modal input').first().fill('2026-12-20 15:00')
  await page.keyboard.press('Enter')
  await page.locator('.ant-modal .ant-btn-primary').click()
  await expect
    .poll(() => command)
    .toMatchObject({
      action: 'arrive',
      orderId: 6,
      containerId: 3,
      rowVer: 'ver',
      containerVersion: 'box2'
    })
})

for (const [langCode, language, all, inProgress, inspection] of [
  ['en', 2, 'All', 'In progress', 'Under inspection'],
  ['ar', 3, 'الكل', 'قيد التنفيذ', 'قيد المعاينة']
]) {
  test('状态标签、当前柜和订单名称使用接口译文 ' + langCode, async ({ page }) => {
    const session = {
      userName: 'test',
      nickName: 'test',
      token: 'mock',
      expiresIn: 3600,
      langCode,
      language,
      langName: langCode,
      isFromRtl: langCode === 'ar'
    }
    await page.route('**/base/api/auth/**', (r) =>
      r.fulfill({ json: { code: 0, data: r.request().url().includes('menus') ? [] : session } })
    )
    const common = { IsActived: true, IsVisibled: true, IsFinished: false, Parts: 'HYCG' }
    await page.route('**/bzss/api/order/sea-order/**', (r) => {
      const options = r.request().url().endsWith('/options')
      const box = !options && r.request().postDataJSON().scope === 'container'
      const data = options
        ? {
            types: [],
            products: [],
            customers: [],
            suppliers: [],
            consignees: [],
            ports: [],
            fees: [],
            statuses: [
              { ...common, StatusLevel: 1, ObjectType: 1, Statusi: 30, DisplayName: inProgress },
              { ...common, StatusLevel: 2, ObjectType: 2, Statusi: 20, DisplayName: inspection },
              {
                ...common,
                StatusLevel: 2,
                ObjectType: 2,
                Statusi: 80,
                DisplayName: 'disabled',
                IsActived: false
              }
            ]
          }
        : {
            primary: [{ Code: 30, Qty: 1 }],
            counts: [{ Code: 20, Qty: 1 }],
            stages: [],
            total: 1,
            items: [
              box
                ? { OrderId: 7, ContainerId: 9, ContainerNo: 'AB1', ContainerStatus: 20 }
                : { OrderId: 7, OrderNo: 'HY7', OrderStatus: 30 }
            ]
          }
      return r.fulfill({ json: { code: 0, data } })
    })
    await page.goto('/order/sea-order')
    const groups = page.locator('main [role=group]')
    await expect(groups.first().getByRole('button')).toHaveText([all + '1', inProgress + '1'])
    await expect(
      page.locator('main [data-row-key]').getByText(inProgress, { exact: true })
    ).toBeVisible()
    await expect(groups.nth(1).getByRole('button')).toHaveText([all + '1', inspection + '1'])
    await groups.nth(1).getByText(inspection).click()
    await expect(
      page.locator('main [data-row-key]').getByText(inspection, { exact: true })
    ).toBeVisible()
  })
}
