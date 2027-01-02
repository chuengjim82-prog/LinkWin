import { mockCostOptions } from './seaCostOptions.mjs'
import { readFile } from 'node:fs/promises'
import { test, expect } from '@playwright/test'

test.beforeEach(async ({ page }) => mockCostOptions(page))

async function openList(page, intercept, optionOverrides) {
  const requests = []
  const statuses = [
    [1, 1, 10, '待确认'],
    [1, 1, 30, '执行中'],
    [2, 1, 0, '待确认'],
    [2, 1, 30, '清关中'],
    [2, 2, 30, '待提柜'],
    [2, 2, 60, '出派中']
  ].map(([StatusLevel, ObjectType, Statusi, DisplayName]) => ({
    StatusLevel,
    ObjectType,
    Statusi,
    DisplayName,
    IsActived: true,
    IsVisibled: true,
    Parts: Statusi === 60 ? 'HYPS' : 'HYCG'
  }))
  const options = {
    statuses,
    customers: [{ Id: 13, NameCn: '华南商贸' }],
    ports: [{ Id: 42, NameCn: '吉达港' }],
    types: [{ Id: 6, DisplayName: '集装箱' }],
    products: [{ Id: 25, DisplayName: '海运清派', Parts: 'HYCG,HYPS' }],
    ...optionOverrides
  }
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
  await page.route('**/bzss/api/order/sea-order/**', async (r) => {
    if (r.request().url().endsWith('/options'))
      return r.fulfill({ json: { code: 0, data: options } })
    const q = r.request().postDataJSON()
    requests.push(q)
    const result = await intercept?.(q)
    if (result) return r.fulfill({ json: result })
    const box = q.scope === 'container'
    const row = {
      OrderId: 88,
      OrderNo: 'HY-88',
      WaybillNo: 'BL-88',
      OrderStatus: 30,
      OrderStage: box ? 50 : 30,
      CustomerName: '华南商贸',
      CustomerCode: 'HNSM',
      ContainerCount: 2,
      ReleasedCount: 0,
      ServName: '海运清派',
      CustomsPortId: 42,
      InvoiceNo: 'INV-88'
    }
    return r.fulfill({
      json: {
        code: 0,
        data: {
          primary: [{ Code: 30, Qty: 1 }],
          stages: [{ Code: 30, Qty: 1 }],
          counts: [
            { Code: 30, Qty: 2 },
            { Code: 60, Qty: 21 }
          ],
          items:
            q.numbers === 'EMPTY'
              ? []
              : box
                ? (q.page === 1 ? [1, 2] : [21]).map((id) => ({
                    ...row,
                    ContainerId: id,
                    ContainerNo: 'BOX-' + id,
                    ContainerStatus: q.code,
                    DeliveryDriver: '司机' + id,
                    SizeType: '40HQ'
                  }))
                : [row],
          total: q.numbers === 'EMPTY' ? 0 : box ? (q.code === 60 ? 21 : 2) : 1
        }
      }
    })
  })
  await page.goto('/order/sea-order')
  await expect(page.getByText('HY-88', { exact: true })).toBeVisible({ timeout: 20000 })
  return requests
}

test('发布后旧选项缺少父级和服务关联时从状态定义恢复导航', async ({ page }) => {
  const requests = await openList(page)
  const statuses = [
    [4, 1, 4, '执行中'],
    [5, 1, 8, '已完成'],
    [10, 2, 40, '清关中'],
    [16, 2, 80, '已还柜']
  ].map(([Id, StatusLevel, Statusi, DisplayName]) => ({
    Id,
    StatusLevel,
    Statusi,
    DisplayName,
    IsActived: true,
    IsVisibled: true,
    Parts: null,
    ObjectType: 2
  }))
  await page.route('**/bzss/api/order/sea-order/options', (r) =>
    r.fulfill({ json: { code: 0, data: { statuses } } })
  )
  await page.route('**/bzss/api/base/serv6-status**', (r) =>
    r.fulfill({
      json: {
        code: 0,
        data: {
          total: 2,
          items: [
            { id: 10, parentId: 4, statusLevel: 2, statusi: 40 },
            { id: 16, parentId: 5, statusLevel: 2, statusi: 80 }
          ]
        }
      }
    })
  )
  await page.reload()
  const primary = page.getByRole('group', { name: '一级状态' })
  const secondary = page.getByRole('group', { name: '二级状态' })
  await expect(secondary.getByText('清关中')).toBeVisible()
  await expect(page.getByText(/状态导航配置不完整/)).toHaveCount(0)
  await primary.getByText('已完成').click()
  await expect(secondary.getByText('清关中')).toHaveCount(0)
  await secondary.getByText('已还柜').click()
  await expect
    .poll(() => requests.at(-1))
    .toMatchObject({ status: 8, code: 80, scope: 'container' })
})

test('按产品组成筛选基础服务状态，保留通用，排除失效服务', async ({ page }) => {
  await openList(page)
  const common = {
    IsActived: true,
    IsVisibled: true,
    ServTypeId: 0,
    ServItemId: 0,
    Parts: null,
    ObjectType: 2
  }
  const statuses = [
    { ...common, StatusLevel: 1, Statusi: 4, DisplayName: '执行中' },
    ...[
      [40, '清关中', 1, 'HYCG'],
      [44, '出派中', 2, 'HYPS'],
      [80, '已还柜', 0, null],
      [41, '停用项', 3, null]
    ].map(([Statusi, DisplayName, ServItemId, Parts]) => ({
      ...common,
      Statusi,
      DisplayName,
      ServItemId,
      Parts,
      StatusLevel: 2,
      ParentStatus: 4
    }))
  ]
  const products = [
    { Id: 1, DisplayName: '仅清关', Parts: 'HYCG', PartIds: '1' },
    { Id: 2, DisplayName: '清派', Parts: 'HYCG,HYPS', PartIds: '1,2' }
  ]
  await page.route('**/bzss/api/order/sea-order/options', (r) =>
    r.fulfill({ json: { code: 0, data: { statuses, products } } })
  )
  await page.reload()
  const panel = page.getByRole('region', { name: '海运订单查询' })
  const secondary = panel.getByRole('group', { name: '二级状态' })
  await expect(secondary.getByText('出派中')).toBeVisible({ timeout: 20000 })
  await expect(secondary.getByText('停用项')).toHaveCount(0)
  await panel.getByRole('button', { name: '展开筛选' }).click()
  for (const product of products) {
    await panel.locator('.ant-select').nth(3).click()
    await page
      .locator('.ant-select-dropdown:visible .ant-select-item-option-content')
      .filter({ hasText: product.DisplayName })
      .click()
    await expect(secondary.getByText('清关中')).toBeVisible()
    await expect(secondary.getByText('已还柜')).toBeVisible()
    await expect(secondary.getByText('出派中')).toHaveCount(product.Id === 1 ? 0 : 1)
  }
})

test('配置父级与货柜清关，未关联服务也可按柜筛选', async ({ page }) => {
  const requests = await openList(page)
  const common = { IsActived: true, IsVisibled: true, Parts: null, ServTypeId: 0 }
  const statuses = [
    {
      ...common,
      StatusLevel: 1,
      Statusi: 4,
      ParentStatus: null,
      ObjectType: 2,
      DisplayName: '执行中',
      NxStatusiY: 8
    },
    {
      ...common,
      StatusLevel: 2,
      Statusi: 40,
      ParentStatus: 4,
      ObjectType: 2,
      DisplayName: '清关中',
      NxStatusiY: 41
    },
    {
      ...common,
      StatusLevel: 2,
      Statusi: 30,
      ParentStatus: 3,
      ObjectType: 1,
      DisplayName: '待申报',
      NxStatusiY: 40
    }
  ]
  await page.route('**/bzss/api/order/sea-order/options', (r) =>
    r.fulfill({ json: { code: 0, data: { statuses } } })
  )
  await page.reload()
  const primary = page.getByRole('group', { name: '一级状态' })
  const secondary = page.getByRole('group', { name: '二级状态' })
  await expect(secondary.getByText('待申报')).toBeVisible({ timeout: 20000 })
  await primary.getByText('执行中').click()
  await expect(secondary.getByText('待申报')).toHaveCount(0)
  await secondary.getByText('清关中').click()
  await expect
    .poll(() => requests.at(-1))
    .toMatchObject({ status: 4, code: 40, scope: 'container' })
})

test('收起只显示单行单号框，粘贴批量编号后展开保留分行和条件', async ({ page }) => {
  const requests = await openList(page)
  const panel = page.getByRole('region', { name: '海运订单查询' })
  const numbers = panel.getByRole('textbox', { name: /订单号/ })
  const expand = panel.getByRole('button', { name: '展开筛选' })
  const form = panel.locator('form')
  await expect(form.getByRole('textbox')).toHaveCount(1)
  await expect(numbers).toHaveJSProperty('tagName', 'INPUT')
  await expect(panel.locator('.ant-picker').first()).toBeHidden()
  expect((await form.boundingBox()).height).toBeLessThanOrEqual(44)
  await numbers.fill('HY-88,')
  await numbers.evaluate((input) => {
    const clipboardData = new globalThis.DataTransfer()
    clipboardData.setData('text/plain', 'BL-88\r\nBL-89')
    input.dispatchEvent(
      new globalThis.ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData })
    )
  })
  await expect(numbers).toHaveValue('HY-88,BL-88 BL-89')
  await numbers.press('Enter')
  await expect.poll(() => requests.at(-1).numbers).toBe('HY-88,BL-88\nBL-89')
  const count = requests.length
  await expand.click()
  await expect(numbers).toHaveJSProperty('tagName', 'TEXTAREA')
  await expect(numbers).toHaveValue('HY-88,BL-88\nBL-89')
  await expect(form.locator('textarea')).toHaveCount(2)
  await expect(form.locator('.ant-picker').first()).toBeVisible()
  if (page.viewportSize().width >= 768) {
    for (const width of [1245, 1091, 768, 1920]) {
      await page.setViewportSize({ width, height: 900 })
      expect((await form.boundingBox()).height).toBeLessThanOrEqual(84)
      expect(await form.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0)
    }
  }
  await panel.getByRole('button', { name: '收起筛选' }).click()
  await expect(numbers).toHaveValue('HY-88,BL-88 BL-89')
  expect(requests).toHaveLength(count)
})

test('组合条件与两级状态同时生效，切换屏宽不丢条件、页码或重复查询', async ({ page }) => {
  const requests = await openList(page)
  await expect(page.getByText('HNSM · 华南商贸', { exact: true })).toBeVisible()
  const mobile = page.viewportSize().width < 768
  const panel = page.getByRole('region', { name: '海运订单查询' })
  const primary = panel.getByRole('group', { name: '一级状态' })
  const secondary = panel.getByRole('group', { name: '二级状态' })
  const numbers = panel.getByRole('textbox', { name: /订单号/ })
  const containers = panel.getByRole('textbox', { name: '柜号' })
  const expand = panel.getByRole('button', { name: '展开筛选' })
  await expect(panel.locator('form [data-action=create]')).toBeVisible()
  await expect(expand).toHaveAttribute('aria-expanded', 'false')
  await expect(panel.locator('.ant-select').first()).toBeHidden()
  await expand.click()
  for (const [index, value] of ['华南商贸', '吉达港', '集装箱', '海运清派'].entries()) {
    await panel.locator('.ant-select').nth(index).click()
    const menu = page.locator('.ant-select-dropdown:visible')
    await expect(menu).toBeInViewport({ ratio: 0.99 })
    await menu.getByText(value).click()
  }
  const calendar = page.locator('.ant-picker-dropdown:visible .ant-picker-cell-in-view')
  await panel.locator('.ant-picker input').first().click()
  const start = await calendar.nth(2).getAttribute('title')
  await calendar.nth(2).click()
  if (mobile) await panel.locator('.ant-picker input').last().click()
  const end = await calendar.nth(13).getAttribute('title')
  await calendar.nth(13).click()
  await expect.poll(() => requests.at(-1)).toMatchObject({ start, end })
  const beforeToggle = requests.length
  await panel.getByRole('button', { name: '收起筛选' }).click()
  await expect(expand).toContainText('(5)')
  await expect(panel.locator('.ant-picker').first()).toBeHidden()
  await expect(panel.locator('.ant-select').first()).toBeHidden()
  await expand.click()
  await expect(panel.locator('.ant-select').first()).toContainText('华南商贸')
  expect(requests).toHaveLength(beforeToggle)
  await numbers.fill('HY-88，BL-88')
  await containers.fill('BOX-1')
  await containers.press('Enter')
  await containers.pressSequentially('BOX-2')
  await expect(containers).toHaveValue('BOX-1\nBOX-2')
  await panel.getByRole('button', { name: '收起筛选' }).click()
  await expect(expand).toContainText('(6)')
  await expect(containers).toBeHidden()
  await primary.getByText('执行中').click()
  const filters = {
    customerId: 13,
    customsPortId: 42,
    servTypeId: 6,
    servNameId: 25,
    start,
    end,
    numbers: 'HY-88，BL-88',
    containerNumbers: 'BOX-1\nBOX-2',
    status: 30,
    size: 20,
    page: 1
  }
  await expect.poll(() => requests.at(-1)).toEqual({ ...filters, scope: 'all' })
  await secondary.getByText('清关中').click()
  await expect.poll(() => requests.at(-1)).toEqual({ ...filters, scope: 'order', code: 30 })
  await secondary.getByText('待提柜').click()
  await expect(page.getByText('BOX-2', { exact: true })).toBeVisible()
  await expect(page.getByText('HNSM · 华南商贸', { exact: true })).toHaveCount(2)
  await expect(page.locator('main [data-row-key]')).toHaveCount(2)
  expect(requests.at(-1)).toEqual({ ...filters, scope: 'container', code: 30 })
  await secondary.getByText('出派中').click()
  await expect(page.locator('main .ant-pagination-total-text')).toContainText('21')
  await expect(panel.getByText('共 21 柜')).toHaveCount(0)
  await page.locator('main .ant-pagination-next').click()
  await expect(page.getByText('BOX-21')).toBeVisible()
  expect(requests.at(-1)).toEqual({ ...filters, scope: 'container', code: 60, page: 2 })
  const before = requests.length
  await page.emulateMedia({ colorScheme: 'dark' })
  for (const width of [767, 768, 1280, 320]) {
    await page.setViewportSize({ width, height: 800 })
    await expect(page.locator('main article[data-row-key]')).toHaveCount(width < 768 ? 1 : 0)
    await expect(page.locator('main tr[data-row-key]')).toHaveCount(width < 768 ? 0 : 1)
    await expect(page.getByText('BOX-21')).toBeVisible()
    await expect(numbers).toHaveValue(filters.numbers)
    await expect(expand).toContainText('(6)')
    await expect(secondary.locator('[aria-pressed=true]')).toContainText('出派中')
    await expect(secondary.locator('[aria-pressed=true]')).toBeInViewport({ ratio: 0.95 })
    expect(await page.locator('main').evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(
      0
    )
  }
  expect(requests).toHaveLength(before)
  await expand.click()
  await expect(containers).toHaveValue(filters.containerNumbers)
  await panel.getByRole('button', { name: '收起筛选' }).click()
  const reset = panel.getByRole('button', { name: '重置' })
  await expect(reset.locator('.anticon-reload')).toBeVisible()
  await reset.click()
  await expect.poll(() => requests.at(-1)).toEqual({ status: 30, page: 1, size: 20, scope: 'all' })
  await expect(numbers).toHaveValue('')
  await expect(expand).toHaveText('展开')
  await expand.click()
  await expect(containers).toHaveValue('')
  await expect(panel.getByText('共 1 单')).toHaveCount(0)
  await expect(page.getByText('HY-88', { exact: true })).toBeVisible()
})

test('编号输入遵循后台上限，快速切换可丢弃慢请求，列表失败可原条件重试', async ({ page }) => {
  const gate = Promise.withResolvers()
  let fail = true
  const requests = await openList(page, async (query) => {
    if (query.numbers === 'SLOW' && query.scope === 'all') await gate.promise
    if (query.numbers === 'RETRY' && fail) {
      fail = false
      return { code: 500, message: '模拟查询失败' }
    }
  })
  const numbers = page.getByRole('textbox', { name: /订单号/ })
  const secondary = page.getByRole('group', { name: '二级状态' })
  const initial = requests.length
  const ids = Array.from({ length: 500 }, (_, i) => 'NO' + i).join('，')
  await page.getByRole('button', { name: '展开筛选' }).click()
  const containers = page.getByRole('textbox', { name: '柜号' })
  await containers.fill(ids + ';EXTRA')
  await expect(page.getByRole('alert')).toContainText('柜号')
  await expect(page.getByRole('button', { name: '导出' })).toBeDisabled()
  await numbers.fill(ids + '\nEXTRA')
  await containers.clear()
  await numbers.press('Enter')
  await expect(page.getByRole('alert')).toContainText('500')
  expect(requests).toHaveLength(initial)
  await numbers.fill(ids + ', NO1')
  await numbers.press('Enter')
  await expect.poll(() => requests.at(-1).numbers).toBe(ids + ', NO1')
  await numbers.fill('SLOW')
  await expect.poll(() => requests.at(-1).numbers).toBe('SLOW')
  try {
    await secondary.getByText('待提柜').click()
    await expect(page.getByText('BOX-2')).toBeVisible()
  } finally {
    gate.resolve()
  }
  await numbers.fill('RETRY')
  await page.locator('[data-action=query]').click()
  await expect(page.getByRole('alert')).toContainText('模拟查询失败')
  await expect(numbers).toHaveValue('RETRY')
  const query = requests.at(-1)
  expect(query).toEqual({ numbers: 'RETRY', size: 20, page: 1, scope: 'container', code: 30 })
  await page.getByRole('button', { name: '重新加载' }).click()
  await expect(page.getByText('BOX-2')).toBeVisible()
  expect(requests.at(-1)).toEqual(query)
  await numbers.fill('EMPTY')
  await expect(page.locator('main .ant-empty-description')).toHaveText('暂无数据')
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(page.getByRole('button', { name: '导出' })).toBeDisabled()
  await numbers.clear()
  await expect(page.getByText('BOX-2')).toBeVisible()
  expect(requests.at(-1)).toEqual({ scope: 'container', code: 30, page: 1, size: 20 })
})

test('切换时区后海运列表与 CSV 同步显示当地时间，订单日期保持不变', async ({ page }) => {
  const items = [
    {
      OrderId: 88,
      OrderNo: 'HY-88',
      OrderStatus: 30,
      ETA: '2026-12-27T22:52:49',
      OrderDate: '2026-12-27T00:00:00'
    }
  ]
  await openList(page, () => ({
    code: 0,
    data: { items, total: 1, primary: [], stages: [], counts: [] }
  }))
  await page.route('**/base/api/auth/time-zones', (r) =>
    r.fulfill({ json: { code: 0, data: [{ code: 'Asia/Riyadh', name: '利雅得' }] } })
  )
  await page.route('**/base/api/auth/time-zone', (r) => {
    expect(r.request().postDataJSON()).toEqual({ timeZone: 'Asia/Riyadh' })
    return r.fulfill({ json: { code: 0, data: null } })
  })
  await page.getByRole('button', { name: /^时区/ }).click()
  await page.getByText('利雅得', { exact: true }).click()
  await expect(page.getByText('2026-12-28 01:52', { exact: true }).first()).toBeAttached()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: '导出' }).click()
  const csv = await readFile(await (await download).path(), 'utf8')
  expect(csv).toContain('"2026-12-28 01:52"')
  expect(csv).toContain('"2026-12-27"')
})

test('订单和货柜分别记忆显示列，导出使用同一筛选及独立列并逐页读取', async ({ page }) => {
  const requests = await openList(page, (query) => {
    if (query.size !== 500 || query.scope !== 'container') return
    const first = query.page === 1
    const items = Array.from({ length: first ? 500 : 1 }, (_, index) => {
      const id = first ? index + 1 : 501
      return {
        ContainerId: id,
        OrderId: 88,
        OrderNo: 'HY-88',
        ContainerNo: 'BOX-' + id,
        ContainerStatus: 30,
        CustomerName: '=Demo,"A"',
        WaybillNo: 'BL-88',
        SizeType: '40HQ'
      }
    })
    return { code: 0, data: { items, total: 501, primary: [], stages: [], counts: [] } }
  })
  const mobile = page.viewportSize().width < 768
  const tools = mobile
    ? page.getByRole('region', { name: '海运订单查询' })
    : page.getByRole('columnheader', { name: /操作/ })
  const columns = tools.getByRole('button', { name: '列设置' })
  await expect(page.getByRole('button', { name: '列设置' })).toHaveCount(1)
  await expect(page.getByRole('button', { name: '导出' })).toHaveCount(1)
  const secondary = page.getByRole('group', { name: '二级状态' })
  async function selectColumns(name, hide) {
    await columns.click()
    const input = page.getByRole('checkbox', { name, exact: true })
    await expect(input).toBeInViewport()
    if (hide) await input.uncheck()
    await expect(input).not.toBeChecked()
    if (mobile)
      await page
        .getByRole('dialog')
        .getByRole('button', { name: '关闭', exact: true })
        .last()
        .click()
    else await columns.click()
    await expect(input).toBeHidden()
  }
  async function download(filename) {
    const wait = page.waitForEvent('download')
    await tools.getByRole('button', { name: '导出' }).click()
    const file = await wait
    expect(file.suggestedFilename()).toBe(filename)
    return readFile(await file.path(), 'utf8')
  }
  await selectColumns('提单号', true)
  await expect(page.getByText('BL-88')).toHaveCount(0)
  const orderFile = await download('海运订单.csv')
  expect(orderFile).toContain('"ID","订单号"')
  expect(orderFile).toContain('"0 / 2"')
  expect(orderFile).not.toContain('提单号')
  const numbers = page.getByRole('textbox', { name: /订单号/ })
  await numbers.fill('HY-88')
  await page.getByRole('button', { name: '展开筛选' }).click()
  await page.getByRole('textbox', { name: '柜号' }).fill('BOX-1;BOX-2')
  await secondary.getByText('待提柜').click()
  await expect(page.getByText('BOX-2', { exact: true })).toBeVisible()
  await selectColumns('柜型', true)
  const boxFile = await download('海运货柜.csv')
  expect(requests.slice(-2)).toEqual(
    [1, 2].map((page) => ({
      page,
      size: 500,
      numbers: 'HY-88',
      containerNumbers: 'BOX-1;BOX-2',
      scope: 'container',
      code: 30
    }))
  )
  expect(boxFile.split('\r\n')).toHaveLength(502)
  expect(boxFile).toContain('"BOX-501"')
  expect(boxFile).toContain('"提单号"')
  expect(boxFile).not.toContain('"柜型"')
  expect(boxFile).toContain('"\'=Demo,""A"""')
  await page.reload()
  await expect(page.getByText('HY-88', { exact: true })).toBeVisible()
  await selectColumns('提单号', false)
  await secondary.getByText('待提柜').click()
  await expect(page.getByText('BOX-2')).toBeVisible()
  await selectColumns('柜型', false)
})

test('第二页打开详情及编辑保存后，保留状态、筛选、列表位置并同步当前页', async ({ page }) => {
  let saved = false
  const requests = await openList(page, (query) => {
    if (query.status !== 10) return
    const items = Array.from({ length: 20 }, (_, i) => {
      const id = 100 + (query.page - 1) * query.size + i
      return {
        OrderId: id,
        OrderNo: 'HY' + id,
        OrderStatus: 10,
        OrderStage: 0,
        WaybillNo: id === 132 && saved ? 'BL-UPDATED' : 'BL' + id
      }
    })
    return {
      code: 0,
      data: {
        primary: [{ Code: 10, Qty: 40 }],
        stages: [{ Code: 0, Qty: 40 }],
        counts: [],
        total: 40,
        items
      }
    }
  })
  await page.route('**/bzss/api/order/sea-order/132', (r) =>
    r.fulfill({
      json: {
        code: 0,
        data: {
          header: {
            Id: 132,
            OrderNo: 'HY132',
            Status1i: 10,
            Status2i: 0,
            RowVer: saved ? 'v2' : 'v1',
            OrderDate: '2026-12-21',
            CustomerId: 13,
            ServTypeId: 6,
            ServNameId: 25,
            CustAgentId: 4
          },
          bill: { WaybillNo: saved ? 'BL-UPDATED' : 'BL132', ConsigneeId: 13 },
          invoice: null,
          boxes: [],
          goods: [],
          files: [],
          parts: [],
          costs: [],
          events: [],
          fees: [],
          documents: []
        }
      }
    })
  )
  await page.route('**/bzss/api/order/sea-order/save', (r) => {
    expect(r.request().postDataJSON()).toMatchObject({
      orderId: 132,
      bill: { WaybillNo: 'BL-UPDATED' }
    })
    saved = true
    return r.fulfill({ json: { code: 0, data: 132 } })
  })
  const primary = page.getByRole('group', { name: '一级状态' })
  const secondary = page.getByRole('group', { name: '二级状态' })
  const numbers = page.getByRole('textbox', { name: /订单号/ })
  await numbers.fill('HY132')
  await primary.getByText('待确认').click()
  await secondary.getByText('待确认').click()
  await page.locator('.ant-pagination-next button').click()
  const row = page.locator('main [data-row-key="132"]')
  const edit = row.getByRole('button', { name: '编辑', exact: true })
  await edit.scrollIntoViewIfNeeded()
  await expect(edit).toBeInViewport()
  const y = (await edit.boundingBox()).y
  const count = requests.length
  await row.getByRole('button', { name: '详情', exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: '返回', exact: true }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect((await edit.boundingBox()).y).toBeCloseTo(y, 0)
  expect(requests).toHaveLength(count)
  await edit.click()
  await page.getByRole('button', { name: '提单信息' }).click()
  await page.getByLabel('提单号', { exact: true }).fill('BL-UPDATED')
  await page.getByRole('button', { name: '保存修改' }).click()
  await expect(page.getByText('海运订单已保存')).toBeVisible()
  await expect(page.getByRole('button', { name: '保存修改' })).toBeEnabled()
  await page.getByRole('button', { name: '返回列表' }).click()
  await expect(row.getByText('BL-UPDATED')).toBeVisible()
  await expect(numbers).toHaveValue('HY132')
  await expect(primary.locator('[aria-pressed=true]')).toContainText('待确认')
  await expect(secondary.locator('[aria-pressed=true]')).toContainText('待确认')
  expect(requests.slice(count)).toEqual([
    { numbers: 'HY132', page: 2, size: 20, status: 10, scope: 'order', code: 0 }
  ])
  expect((await edit.boundingBox()).y).toBeCloseTo(y, 0)
})

test('选项加载失败能在新增抽屉中重试，保留未提交备注', async ({ page }) => {
  await openList(page)
  let failed = true
  await page.route('**/bzss/api/order/sea-order/options', (r) =>
    failed ? r.fulfill({ json: { code: 503, message: '读取选项失败' } }) : r.fallback()
  )
  await page.reload()
  await expect(page.getByRole('alert')).toContainText('订单选项加载失败')
  await page.getByRole('button', { name: '新增海运订单' }).click()
  const drawer = page.getByRole('dialog', { name: '新增海运订单' })
  const remark = drawer.getByLabel('备注')
  await remark.fill('请联系收货人')
  await expect(drawer.getByText('请先在客户管理中添加并启用客户')).toHaveCount(0)
  failed = false
  await drawer.getByRole('button', { name: '重新加载' }).click()
  await expect(drawer.getByRole('alert')).toHaveCount(0)
  await expect(remark).toHaveValue('请联系收货人')
  await drawer.getByRole('combobox', { name: '客户' }).click()
  await expect(page.locator('.ant-select-dropdown:visible').getByText('华南商贸')).toBeVisible()
})

test('导出时遇到缺页、重复记录或总数变化，提示重试且不下载不完整的 CSV', async ({ page }) => {
  const downloads = []
  page.on('download', (file) => downloads.push(file.suggestedFilename()))
  let mode = 'empty'
  const requests = await openList(page, ({ page: current, size }) => {
    if (size !== 500) return
    const row = (OrderId) => ({ OrderId, OrderNo: 'HY' + OrderId, OrderStatus: 30 })
    const items =
      current === 1
        ? Array.from({ length: 500 }, (_, i) => row(501 - i))
        : mode === 'empty'
          ? []
          : mode === 'duplicate'
            ? [row(2)]
            : [row(1)]
    const total = current === 2 && mode === 'changed' ? 502 : 501
    return { code: 0, data: { items, total, primary: [], stages: [], counts: [] } }
  })
  const button = page.getByRole('button', { name: '导出' })
  for (const scenario of ['empty', 'duplicate', 'changed']) {
    mode = scenario
    const before = requests.length
    await button.click()
    await expect.poll(() => requests.length).toBe(before + 2)
    const notice = page.getByRole('dialog', { name: '提示' })
    await expect(notice).toContainText('未生成文件')
    await notice.getByRole('button', { name: '知道了' }).click()
    await expect(notice).toBeHidden()
    await expect(button).toBeEnabled()
  }
  expect(downloads).toEqual([])
  mode = 'complete'
  const wait = page.waitForEvent('download')
  await button.click()
  expect((await wait).suggestedFilename()).toBe('海运订单.csv')
})

test('选项加载前和加载失败时不导出尚未解析的状态、口岸和供应商', async ({ page }) => {
  await openList(page)
  const gate = Promise.withResolvers()
  let failed = true
  await page.route('**/bzss/api/order/sea-order/options', async (r) => {
    if (!failed) return r.fallback()
    await gate.promise
    return r.fulfill({ json: { code: 500, message: 'failed' } })
  })
  await page.reload()
  const download = page.getByRole('button', { name: '导出' })
  try {
    await expect(page.getByText('HY-88', { exact: true })).toBeVisible()
    await expect(download).toBeDisabled()
  } finally {
    gate.resolve()
  }
  await expect(page.getByRole('alert')).toContainText('订单选项加载失败')
  await expect(download).toBeDisabled()
  failed = false
  await page.getByRole('button', { name: '重新加载' }).click()
  await expect(download).toBeEnabled()
})

test('选项更新移除已选货柜待办时退回当前一级全部，保留筛选并清空旧 code', async ({ page }) => {
  const requests = await openList(page)
  const primary = page.getByRole('group', { name: '一级状态' })
  const secondary = page.getByRole('group', { name: '二级状态' })
  const numbers = page.getByRole('textbox', { name: /订单号/ })
  await numbers.fill('HY-88')
  await primary.getByText('执行中').click()
  await secondary.getByText('待提柜').click()
  await expect(page.getByText('BOX-1')).toBeVisible()
  const common = { IsActived: true, IsVisibled: true, ObjectType: 1, Statusi: 30, Parts: 'HYCG' }
  await page.route('**/bzss/api/order/sea-order/options', (r) =>
    r.fulfill({
      json: {
        code: 0,
        data: {
          statuses: [
            { ...common, StatusLevel: 1, DisplayName: '执行中' },
            { ...common, StatusLevel: 2, DisplayName: '清关中' }
          ],
          custAgents: [{ Id: 5, NameCn: '清关代理商' }]
        }
      }
    })
  )
  await page.getByRole('button', { name: '新增海运订单' }).click()
  const popup = page.getByRole('dialog', { name: '新增海运订单' })
  await popup.getByRole('combobox', { name: '清关代理' }).click()
  await expect(page.locator('.ant-select-dropdown:visible')).toContainText('清关代理商')
  await page.keyboard.press('Escape')
  await popup.getByRole('button', { name: '返回', exact: true }).click()
  await expect(secondary.getByText('待提柜')).toHaveCount(0)
  await expect(secondary.locator('[aria-pressed=true]')).toContainText('全部')
  await expect(primary.locator('[aria-pressed=true]')).toContainText('执行中')
  await expect
    .poll(() => requests.at(-1))
    .toEqual({ numbers: 'HY-88', status: 30, scope: 'all', page: 1, size: 20 })
  await expect(numbers).toHaveValue('HY-88')
})

function detailFor(id, status) {
  return {
    header: { Id: id, OrderNo: 'HY-' + id, Status1i: status, Status2i: 0, RowVer: 'v' + status },
    bill: null,
    invoice: null,
    boxes: [],
    goods: [],
    parts: [],
    fees: [],
    files: [],
    events: [],
    costs: [],
    documents: []
  }
}

function reviewListResult({ Id, OrderNo, Status1i, Status2i, Status1Id, Status2Id }) {
  return {
    code: 0,
    data: {
      primary: [{ Code: Status1i, Qty: 1 }],
      stages: [{ Code: Status2i, Qty: 1 }],
      counts: [],
      items: [
        { OrderId: Id, OrderNo, OrderStatus: Status1i, OrderStage: Status2i, Status1Id, Status2Id }
      ],
      total: 1
    }
  }
}

test('无审核权限时待审核订单只显示详情入口', async ({ page }) => {
  await openList(page, () => reviewListResult(detailFor(88, 2).header), { canApprove: false })
  await expect(page.getByRole('button', { name: '详情', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: '审核', exact: true })).toHaveCount(0)
})

async function openReviewList(page, canRollback = false) {
  const stage = {
    ObjectType: 1,
    Code: 'PendingDocs',
    IsActived: true,
    IsVisibled: true,
    DisplayName: '待审核'
  }
  const order = detailFor(88, 2)
  Object.assign(order.header, {
    Status2i: 20,
    Status1Id: 102,
    Status2Id: 120,
    CustomerName: '华南商贸',
    ServTypeName: '集装箱',
    ServName: '清关'
  })
  order.bill = { WaybillNo: 'BL-88' }
  order.files = [
    {
      Id: 51,
      AttnType: 'BL',
      AttnName: '提单',
      NeAudit: true,
      IsNeedful: true,
      IsUpload: true,
      IsAudit: true,
      AuditResult: 1,
      FormFileId: 61,
      FileNameO: 'BL-88.pdf'
    }
  ]
  const requests = await openList(page, () => reviewListResult(order.header), {
    canApprove: true,
    canRollback,
    suppliers: [{ Id: 71, Code: 'DEL', DisplayName: '派送公司' }],
    custAgents: [
      { Id: 73, Code: 'AG', DisplayName: '原代理' },
      { Id: 72, Code: 'CG', DisplayName: '清关公司' }
    ],
    statuses: [
      { ...stage, Id: 101, StatusLevel: 1, Statusi: 1, Code: 'Pending', DisplayName: '待确认' },
      { ...stage, Id: 102, StatusLevel: 1, Statusi: 2, DisColor: 'orange' },
      { ...stage, Id: 103, StatusLevel: 1, Statusi: 3, Code: 'Declare', DisplayName: '待申报' },
      {
        ...stage,
        Id: 110,
        StatusLevel: 2,
        Statusi: 10,
        ParentStatus: 1,
        Code: 'Pending',
        DisplayName: '待确认'
      },
      {
        ...stage,
        Id: 130,
        StatusLevel: 2,
        Statusi: 30,
        ParentStatus: 3,
        Code: 'PendingOpen',
        NxStatusiY: 31,
        DisplayName: '待上网'
      },
      {
        ...stage,
        Id: 131,
        StatusLevel: 2,
        Statusi: 31,
        ParentStatus: 3,
        NxStatusiY: 40,
        Code: 'PendingDecl',
        DisplayName: '待申报'
      },
      {
        ...stage,
        Id: 120,
        StatusLevel: 2,
        Statusi: 20,
        ParentStatus: 2,
        NxStatusiY: 30,
        NxStatusiN: 90,
        CanCancel: true
      },
      {
        ...stage,
        StatusLevel: 2,
        Statusi: 90,
        ParentStatus: 9,
        Code: 'Canceled',
        DisplayName: '已取消'
      }
    ]
  })
  return { order, requests }
}

test('管理员在待审核只显示资料退回，待上网仍可退回上一步', async ({ page }) => {
  const { order } = await openReviewList(page, true)
  await page.route('**/bzss/api/order/sea-order/88', (route) =>
    route.fulfill({ json: { code: 0, data: order } })
  )
  await page.getByRole('button', { name: '审核', exact: true }).click()
  const buttons = page.locator('footer').getByRole('button')
  await expect(buttons).toHaveText(['取消委托', '退回资料上传', '资料审核通过'])
  Object.assign(order.header, { Status1i: 3, Status1Id: 103, Status2i: 30, Status2Id: 130 })
  await page.goto('/order/sea-order?declare=88')
  await page.locator('footer').getByRole('button', { name: '退回上一步' }).click()
  const dialog = page.getByRole('dialog', { name: '退回上一步' })
  await dialog.getByRole('button', { name: '确认退回' }).click()
  await expect(dialog.getByText('请填写退回原因')).toBeVisible()
})

test('退回资料上传需填写原因，退回后回到列表可编辑', async ({ page }) => {
  const { order } = await openReviewList(page)
  Object.assign(order.files[0], { AuditResult: 2, IsNeedful: false })
  const commands = []
  await page.route('**/bzss/api/order/sea-order/88', (route) =>
    route.fulfill({ json: { code: 0, data: order } })
  )
  await page.route('**/bzss/api/order/sea-order/command', (route) => {
    commands.push(route.request().postDataJSON())
    Object.assign(order.header, {
      Status1i: 1,
      Status2i: 10,
      Status1Id: 101,
      Status2Id: 110,
      RowVer: 'v3'
    })
    return route.fulfill({ json: { code: 0, data: 88 } })
  })
  const review = page.getByRole('button', { name: '审核', exact: true })
  await review.click()
  const footer = page.getByRole('region', { name: '订单审核' }).locator('footer')
  const sendBack = footer.getByRole('button', { name: '退回资料上传' })
  await expect(sendBack).toBeInViewport({ ratio: 0.99 })
  await expect(footer.getByRole('button')).toHaveText(['取消委托', '退回资料上传', '资料审核通过'])
  await footer.getByRole('button', { name: '资料审核通过' }).click()
  await expect(page.getByText('有文件审核未通过，请退回资料上传')).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(commands).toHaveLength(0)
  await sendBack.click()
  const dialog = page.getByRole('dialog', { name: '退回资料上传' })
  await expect(dialog).toContainText('待确认')
  const confirm = dialog.getByRole('button', { name: '确认退回' })
  const reason = dialog.getByLabel('退回原因')
  await reason.fill('   ')
  await confirm.click()
  await expect(dialog.getByText('请填写退回原因')).toBeVisible()
  expect(commands).toHaveLength(0)
  await reason.fill('请重新上传清晰的发票')
  await confirm.click()
  await expect(page).toHaveURL(/\/order\/sea-order$/)
  await expect(page.getByRole('button', { name: '编辑', exact: true })).toBeVisible()
  await expect(review).toHaveCount(0)
  await expect(page.locator('main [data-row-key="88"]')).toContainText('待确认')
  expect(commands).toHaveLength(1)
  expect(commands[0]).toMatchObject({
    orderId: 88,
    rowVer: 'v2',
    action: 'returnDocs',
    values: { Reason: '请重新上传清晰的发票' }
  })
})

test('待审核订单在主页面审核，返回保留筛选且刷新可重试', async ({ page }, testInfo) => {
  if (testInfo.project.name === 'narrow') await page.emulateMedia({ colorScheme: 'dark' })
  const { order, requests } = await openReviewList(page)
  order.header.CustAgentId = 73
  let reads = 0
  let fail = false
  await page.route('**/bzss/api/order/sea-order/88', (route) => {
    reads++
    return route.fulfill({
      json: fail ? { code: 503, message: '审核资料读取失败' } : { code: 0, data: order }
    })
  })
  await page.route('**/bzss/api/order/sea-order/command', (route) => {
    expect(route.request().postDataJSON()).toMatchObject({
      orderId: 88,
      action: 'passDocs',
      values: { ClearanceMode: 2, CustAgentId: 72 },
      rowVer: 'v2'
    })
    Object.assign(order.header, {
      Status1i: 3,
      Status1Id: 103,
      Status2i: 30,
      Status2Id: 130,
      RowVer: 'v3'
    })
    return route.fulfill({ json: { code: 0, data: 88 } })
  })
  const search = page.getByRole('textbox', { name: /订单号/ })
  await search.fill('HY-88')
  await search.press('Enter')
  await expect.poll(() => requests.at(-1).numbers).toBe('HY-88')
  const link = page.getByText('HY-88', { exact: true }).filter({ visible: true })
  const reviewButton = page.getByRole('button', { name: '审核', exact: true })
  const details = page.getByRole('button', { name: '详情', exact: true })
  const online = page.getByRole('button', { name: '上网', exact: true })
  await expect(online).toHaveCount(0)
  await expect(reviewButton.locator('.anticon-audit')).toBeVisible()
  await expect(details).toBeVisible()
  expect((await reviewButton.boundingBox()).x).toBeLessThan((await details.boundingBox()).x)
  await reviewButton.click()
  const review = page.getByRole('region', { name: '订单审核' })
  const files = review.getByRole('tab', { name: '订单附件 1/1' })
  await expect(page).toHaveURL(/\/order\/sea-order\?review=88$/)
  await expect(files).toHaveAttribute('aria-selected', 'true')
  await expect(files).toBeInViewport({ ratio: 0.99 })
  await expect(review.getByText('BL-88.pdf')).toBeVisible()
  const footer = review.locator('footer')
  const approve = footer.getByRole('button', { name: '资料审核通过' })
  const cancel = footer.getByRole('button', { name: '取消委托' })
  await expect(footer).toContainText('已上传 1 / 1')
  await expect(approve).toBeInViewport({ ratio: 0.99 })
  await expect(cancel).toBeInViewport({ ratio: 0.99 })
  expect((await cancel.boundingBox()).x).toBeLessThan((await approve.boundingBox()).x)
  const bottom = await footer.evaluate((el) => el.getBoundingClientRect().bottom)
  expect(bottom).toBeGreaterThan(page.viewportSize().height - 24)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(search).toBeHidden()
  expect(reads).toBe(1)
  if (process.env.LW_REVIEW_SCREENSHOTS)
    await page.screenshot({
      path: process.env.LW_REVIEW_SCREENSHOTS + '/' + testInfo.project.name + '.png',
      animations: 'disabled'
    })
  await review.getByRole('button', { name: '返回列表' }).click()
  await expect(search).toHaveValue('HY-88')
  await link.click()
  await expect(files).toHaveAttribute('aria-selected', 'true')
  const count = requests.length
  fail = true
  const failedDetail = page.waitForResponse('**/bzss/api/order/sea-order/88')
  await page.reload()
  await failedDetail
  await expect(page.getByText('审核资料读取失败')).toBeVisible()
  fail = false
  // 清单超过一屏时，翻到末行前后都应能操作整单。
  order.files = Array.from({ length: 15 }, (_, i) => ({
    ...order.files[0],
    Id: 51 + i,
    FormFileId: 61 + i,
    FileNameO: 'BL-' + (88 + i) + '.pdf'
  }))
  await page.getByRole('button', { name: '重新加载' }).click()
  await expect(review.getByRole('tab', { name: '订单附件 15/15' })).toHaveAttribute(
    'aria-selected',
    'true'
  )
  const lastFile = review.getByText('BL-102.pdf')
  await expect(lastFile).not.toBeInViewport()
  await expect(approve).toBeInViewport({ ratio: 0.99 })
  await lastFile.evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await expect(lastFile).toBeInViewport()
  await expect(approve).toBeInViewport({ ratio: 0.99 })
  expect((await lastFile.boundingBox()).y).toBeLessThan((await footer.boundingBox()).y)
  expect(requests).toHaveLength(count)
  await approve.click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('combobox', { name: '清关方式' }).click()
  const options = page.locator('.ant-select-dropdown:visible .ant-select-item-option-content')
  await options.filter({ hasText: '仅外包清关' }).click()
  await expect(dialog).toContainText('AG · 原代理')
  await dialog.getByRole('combobox', { name: '清关代理' }).click()
  await expect(options).toHaveText(['AG · 原代理', 'CG · 清关公司'])
  await options.filter({ hasText: 'CG · 清关公司' }).click()
  await page.locator('.ant-modal .ant-btn-primary').click()
  await expect(page).toHaveURL(/\/order\/sea-order$/)
  await expect(link).toBeVisible()
  await expect(reviewButton).toHaveCount(0)
  await expect(page.locator('main [data-row-key="88"]')).toContainText('待上网')
  await expect(details).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(online.locator('.anticon-global')).toBeVisible()
  expect((await online.boundingBox()).x).toBeLessThan((await details.boundingBox()).x)
  await online.click()
  await expect(page).toHaveURL(/declare=88$/)
  await expect(page.getByRole('dialog')).toContainText('登记 MASAR')
})

test('命令保存成功后详情暂不可用，失败可重读，不能再次提交旧操作', async ({ page }) => {
  await openList(page)
  let commands = 0
  let failed = false
  const gate = Promise.withResolvers()
  await page.route('**/bzss/api/order/sea-order/88', async (r) => {
    if (failed) {
      await gate.promise
      return r.fulfill({ json: { code: 503, message: '读取失败' } })
    }
    return r.fulfill({ json: { code: 0, data: detailFor(88, commands ? 10 : 40) } })
  })
  await page.route('**/bzss/api/order/sea-order/command', (r) => {
    expect(r.request().postDataJSON()).toMatchObject({
      orderId: 88,
      action: 'submit',
      rowVer: 'v40'
    })
    commands++
    failed = true
    return r.fulfill({ json: { code: 0, data: 88 } })
  })
  await page.getByText('HY-88', { exact: true }).click()
  const detail = page.getByRole('dialog', { name: /HY-88/ })
  const submit = detail.getByRole('button', { name: '提交委托', exact: true })
  await submit.click()
  const nextRead = page.waitForRequest('**/bzss/api/order/sea-order/88')
  await page.locator('.ant-modal .ant-btn-primary').click()
  await nextRead
  try {
    await expect(submit).toBeHidden()
  } finally {
    gate.resolve()
  }
  await expect(detail.getByRole('alert')).toContainText('重新读取')
  await expect(submit).toBeHidden()
  failed = false
  await detail.getByRole('button', { name: '重新读取' }).click()
  await expect(detail.getByRole('alert')).toHaveCount(0)
  await expect(detail.getByRole('button', { name: '编辑订单' })).toBeVisible()
  await expect(submit).toHaveCount(0)
  expect(commands).toBe(1)
})

test('空业务阶段按后台的 0 处理，管理状态不使用同码的货柜定义', async ({ page }) => {
  await openList(page, () => ({
    code: 0,
    data: {
      primary: [{ Code: 30, Qty: 1 }],
      stages: [],
      counts: [],
      total: 1,
      items: [{ OrderId: 88, OrderNo: 'HY-88', OrderStatus: 30, OrderStage: null }]
    }
  }))
  const common = { IsActived: true, IsVisibled: true, Statusi: 30, StatusLevel: 1, ObjectType: 1 }
  await page.route('**/bzss/api/order/sea-order/options', (r) =>
    r.fulfill({
      json: {
        code: 0,
        data: {
          statuses: [
            { ...common, ObjectType: 2, DisplayName: '货柜同码' },
            { ...common, DisplayName: '执行中' },
            { ...common, StatusLevel: 2, DisplayName: '清关中', Parts: 'HYCG' }
          ]
        }
      }
    })
  )
  await page.reload()
  const row = page.locator('main [data-row-key="88"]')
  await expect(row.getByText('执行中', { exact: true })).toBeVisible()
  await expect(row.getByRole('button', { name: '编辑', exact: true })).toBeVisible()
  await expect(page.getByText('货柜同码')).toHaveCount(0)
})

test('重复行标识与无效选项可重试，详情不展示其他订单或货柜', async ({ page }) => {
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  let duplicate = false
  await openList(page, (q) => {
    if (!duplicate || q.scope !== 'container') return
    const row = { OrderId: 88, ContainerId: 3, OrderNo: 'HY-88', ContainerNo: 'DUP' }
    return { code: 0, data: { items: [row, row], total: 2, primary: [], counts: [], stages: [] } }
  })
  await page.route(
    '**/bzss/api/order/sea-order/options',
    (r) => r.fulfill({ json: { code: 0, data: { customers: [null], statuses: [] } } }),
    { times: 1 }
  )
  await page.reload()
  const alert = page.getByRole('alert')
  await expect(alert).toContainText('订单选项加载失败')
  expect(errors).toEqual([])
  await alert.getByRole('button', { name: '重新加载' }).click()
  await expect(alert).toHaveCount(0)
  let wrongOrder = true
  await page.route('**/bzss/api/order/sea-order/88', (r) =>
    r.fulfill({ json: { code: 0, data: detailFor(wrongOrder ? 99 : 88, 10) } })
  )
  await page.getByText('HY-88', { exact: true }).click()
  const notice = page.getByRole('dialog', { name: '提示' })
  await expect(notice).toContainText('订单详情')
  await expect(page.getByText('HY-99')).toHaveCount(0)
  await notice.getByRole('button', { name: '知道了' }).click()
  wrongOrder = false
  duplicate = true
  await page.getByRole('group', { name: '二级状态' }).getByText('待提柜').click()
  await expect(alert).toContainText('重复')
  duplicate = false
  await alert.getByRole('button', { name: '重新加载' }).click()
  await page.getByText('BOX-1', { exact: true }).click()
  await expect(page.getByText(/该货柜已不在当前订单/)).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('新筛选结果未返回时不沿用旧条件下的状态计数', async ({ page }) => {
  const gate = Promise.withResolvers()
  const requests = await openList(page, async (query) => {
    if (query.numbers !== 'HY-NEW') return
    await gate.promise
    return {
      code: 0,
      data: {
        primary: [{ Code: 30, Qty: 3 }],
        counts: [{ Code: 60, Qty: 8 }],
        stages: [],
        total: 3,
        items: [{ OrderId: 89, OrderNo: 'HY-NEW', OrderStatus: 30 }]
      }
    }
  })
  const all = page.getByRole('group', { name: '一级状态' }).getByRole('button').first()
  const delivery = page
    .getByRole('group', { name: '二级状态' })
    .getByRole('button', { name: /出派中/ })
  await expect(all).toHaveText('全部1')
  await expect(delivery).toHaveText('出派中21')
  const number = page.getByRole('textbox', { name: /订单号/ })
  await number.fill('HY-NEW')
  await number.press('Enter')
  try {
    await expect.poll(() => requests.at(-1).numbers).toBe('HY-NEW')
    await expect(all).toHaveText('全部')
    await expect(delivery).toHaveText('出派中')
  } finally {
    gate.resolve()
  }
  await expect(all).toHaveText('全部3')
  await expect(delivery).toHaveText('出派中8')
})

test('编辑保存后重读失败，返回详情仍需要同步新版本才能操作', async ({ page }) => {
  await openList(page)
  const order = detailFor(88, 10)
  Object.assign(order.header, {
    OrderDate: '2026-12-21',
    CustomerId: 13,
    ServTypeId: 6,
    ServNameId: 25,
    CustAgentId: 9
  })
  let saved = 0,
    fail = false
  await page.route('**/bzss/api/order/sea-order/88', (r) =>
    r.fulfill({ json: fail ? { code: 503, message: '读取失败' } : { code: 0, data: order } })
  )
  await page.route('**/bzss/api/order/sea-order/save', (r) => {
    expect(r.request().postDataJSON()).toMatchObject({
      orderId: 88,
      rowVer: 'v10',
      values: { Remark: '已保存' }
    })
    fail = true
    saved++
    return r.fulfill({ json: { code: 0, data: 88 } })
  })
  await page.getByText('HY-88', { exact: true }).click()
  const drawer = page.getByRole('dialog', { name: /HY-88/ })
  const edit = drawer.getByRole('button', { name: '编辑订单' })
  await edit.click()
  await page.getByLabel('备注', { exact: true }).fill('已保存')
  await page.getByRole('button', { name: '保存修改' }).click()
  await expect(page.getByText(/修改已保存，读取最新订单失败/)).toBeVisible()
  await page.getByRole('button', { name: '返回详情' }).click()
  await expect(drawer.getByRole('alert')).toContainText('重新读取')
  await expect(edit).toBeHidden()
  fail = false
  order.header.Status1i = 20
  order.header.RowVer = 'v20'
  await drawer.getByRole('button', { name: '重新读取' }).click()
  await expect(page).toHaveURL(/\/order\/sea-order\?review=88$/)
  await expect(drawer).toHaveCount(0)
  await expect(page.getByRole('tab', { name: /订单附件/ })).toHaveAttribute('aria-selected', 'true')
  await expect(edit).toHaveCount(0)
  expect(saved).toBe(1)
})

test('从链接进入编辑页加载失败可就地重试，重试不加载列表', async ({ page }) => {
  const requests = await openList(page)
  const count = requests.length
  let failed = true
  await page.route('**/bzss/api/order/sea-order/88', (r) =>
    r.fulfill({
      json: failed ? { code: 502, message: '订单暂不可用' } : { code: 0, data: detailFor(88, 10) }
    })
  )
  await page.goto('/order/sea-order?edit=88')
  await expect(page.getByText('订单暂不可用')).toBeVisible()
  failed = false
  await page.getByRole('button', { name: '重新加载' }).click()
  await expect(page.getByRole('button', { name: '保存修改' })).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(requests).toHaveLength(count)
})

test('执行中订单可处理不同阶段货柜，已结束的柜只在详情展示', async ({ page }) => {
  const order = detailFor(88, 4)
  Object.assign(order.header, { Status2i: 40, Status2Id: 140 })
  order.boxes = [40, 41, 80].map((code) => ({
    Id: code,
    ContainerNo: 'BOX-' + code,
    Status2i: code,
    Status2Id: 100 + code
  }))
  const common = { IsActived: true, IsVisibled: true }
  await openList(page, () => reviewListResult(order.header), {
    statuses: [
      { ...common, StatusLevel: 1, Statusi: 4, ObjectType: 1, DisplayName: '执行中' },
      ...[
        [40, '清关中', 41],
        [41, '查验中', 80],
        [80, '已还柜', 0]
      ].map(([code, name, next]) => ({
        ...common,
        Id: 100 + code,
        StatusLevel: 2,
        Statusi: code,
        ObjectType: 2,
        DisplayName: name,
        ParentStatus: 4,
        NxStatusiY: next,
        IsFinished: !next
      }))
    ]
  })
  await page.route('**/bzss/api/order/sea-order/88', (r) =>
    r.fulfill({ json: { code: 0, data: order } })
  )
  await expect(page.getByRole('button', { name: '详情', exact: true })).toBeVisible()
  await page.getByRole('button', { name: '清关中 · 货柜操作' }).click()
  const drawer = page.getByRole('dialog')
  await expect(drawer).toContainText('BOX-40')
  await expect(drawer).toContainText('BOX-41')
  await expect(drawer).not.toContainText('BOX-80')
  await expect(drawer.getByRole('button', { name: 'Y → 查验中' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(drawer).toBeHidden()
  await page.getByRole('button', { name: '详情', exact: true }).click()
  await expect(drawer).toContainText('BOX-80')
})

test('待申报订单在主页面登记，刷新和返回列表保留正确入口', async ({ page }) => {
  const { order } = await openReviewList(page)
  Object.assign(order.header, { Status1i: 3, Status1Id: 103, Status2i: 30, Status2Id: 130 })
  await page.route('**/bzss/api/order/sea-order/88', (route) =>
    route.fulfill({ json: { code: 0, data: order } })
  )
  await page.getByRole('button', { name: '详情', exact: true }).click()
  await expect(page).toHaveURL(/declare=88$/)
  const region = page.getByRole('region', { name: '订单申报' })
  const bill = region.getByRole('tab', { name: '提单与申报' })
  await expect(bill).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  const footer = region.locator('footer')
  const masar = footer.getByRole('button', { name: '登记 MASAR' })
  await expect(masar).toBeInViewport()
  await expect(region.getByText('待上网', { exact: true })).toBeVisible()
  await expect(footer.getByRole('button', { name: '登记 Fasha 申报' })).toHaveCount(0)
  let checks = 0
  await page.route('**/bzss/api/order/sea-order/command', (route) => {
    expect(route.request().postDataJSON().action).toBe('masarQuery')
    checks++
    Object.assign(order.bill, {
      MasarCheckMsg: 'Confirm',
      MasarCandidateAt: '2026-12-30T12:00:00Z'
    })
    return route.fulfill({ json: { code: 0, data: 88 } })
  })
  await masar.click()
  await expect(page.getByRole('dialog')).toContainText('MASAR')
  expect(checks).toBe(0)
  await page.getByRole('button', { name: '立即查询' }).click()
  await expect(page.getByRole('dialog')).toContainText('已上网，请核对时间并登记')
  expect(checks).toBe(1)
  await page.locator('.ant-modal-close').click()
  Object.assign(order.header, { Status2i: 31, Status2Id: 131 })
  order.bill.MasarSeenAt = '2026-12-30T12:00:00'
  await page.reload()
  await expect(region).toBeVisible({ timeout: 20000 })
  await expect(bill).toHaveAttribute('aria-selected', 'true')
  await expect(masar).toHaveCount(0)
  await expect(footer.getByRole('button', { name: '登记 Fasha 申报' })).toBeInViewport()
  await region.getByRole('button', { name: '返回列表' }).click()
  await expect(page).toHaveURL(/sea-order$/)
  await expect(page.getByRole('button', { name: '详情', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: '上网', exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: '申报', exact: true }).click()
  await expect(page.getByRole('dialog')).toContainText('登记 Fasha 申报')
  await page.keyboard.press('Escape')
  await region.getByRole('button', { name: '返回列表' }).click()
  await page.getByRole('button', { name: 'HY-88', exact: true }).click()
  await expect(page).toHaveURL(/declare=88$/)
  await expect(bill).toBeVisible()
})
