import { test, expect } from '@playwright/test'
import { button, choice, field, rowAt } from './cgBjTemplateFixture.mjs'
import {
  infoApi,
  itemApi,
  mockQuotes,
  quotePath,
  details,
  combo,
  save,
  shot,
  prepareQuoteTable
} from './cgBjQuoteFixture.mjs'

test.beforeEach(prepareQuoteTable)

test('从详情返回后再改名称，不覆盖详情已读到的待审核状态和供应商', async ({ page }) => {
  const calls = await mockQuotes(page)
  await page.goto(quotePath)
  const row = rowAt(page)
  await expect(row.getByText('草稿')).toBeVisible()
  Object.assign(calls.quotes[0], {
    statusi: 2,
    statuss: '待审核',
    supplierId: 43,
    remark: '详情最新备注'
  })
  await button(row, '编辑').click()
  await expect(
    page.getByRole('region', { name: '编辑采购报价单' }).getByText('详情最新备注')
  ).toBeVisible()
  await button(page, '返回列表').click()
  await button(row, '编辑报价名称').click()
  await field(row, '报价名称').fill('只改名称')
  await field(row, '报价名称').press('Enter')
  await expect.poll(() => calls.writes.length).toBe(1)
  expect(calls.writes[0].body).toMatchObject({
    statusi: 2,
    supplierId: 43,
    remark: '详情最新备注',
    bjName: '只改名称'
  })
  expect(calls.writes[0].target).toBe(infoApi + '/1')
  expect(calls.searches).toHaveLength(1)
})

test('详情中的最新状态已移出草稿页签，返回时核对原筛选', async ({ page }) => {
  const calls = await mockQuotes(page)
  await page.goto(quotePath)
  await page.getByRole('tab', { name: '草稿' }).click()
  await expect.poll(() => calls.searches.at(-1)?.statusi).toBe(1)
  const row = rowAt(page)
  await expect(button(row, '编辑报价单号')).toHaveText('BJ-SEA-001')
  Object.assign(calls.quotes[0], { statusi: 2, statuss: '待审核' })
  await button(row, '编辑').click()
  await expect(
    page.getByRole('region', { name: '编辑采购报价单' }).getByText('待审核')
  ).toBeVisible()
  await button(page, '返回列表').click()
  await expect(button(row, '编辑报价单号')).toHaveText('BJ-SEA-002')
  expect(calls.writes).toHaveLength(0)
  expect(calls.searches.at(-1)).toMatchObject({ page: 1, statusi: 1 })
})

test('慢保存完成后不抢回已转移到筛选栏的输入焦点', async ({ page }) => {
  const calls = await mockQuotes(page)
  const wait = Promise.withResolvers()
  calls.wait = wait.promise
  await page.goto(quotePath)
  const row = rowAt(page)
  await button(row, '编辑报价名称').click()
  const name = field(row, '报价名称')
  await name.fill('已提交')
  await name.press('Enter')
  await expect(row.getByRole('status')).toBeVisible()
  const filter = field(page, '综合关键字')
  await filter.click()
  await expect(filter).toBeFocused()
  wait.resolve()
  await expect(row.getByRole('status')).toHaveCount(0)
  await expect(filter).toBeFocused()
  await page.keyboard.type('CNY')
  await expect.poll(() => calls.searches.at(-1)?.keyword).toBe('CNY')
  expect(calls.writes).toHaveLength(1)
})

test('点其他格的清除按钮时先保存名称再清空业务子类', async ({ page }) => {
  const calls = await mockQuotes(page)
  await page.goto(quotePath)
  const row = rowAt(page)
  await button(row, '编辑报价名称').click()
  await field(row, '报价名称').fill('先保存名称')
  const type = combo(row, '业务子类')
  await type.hover()
  const wait = Promise.withResolvers()
  calls.wait = wait.promise
  await row.locator('.ant-select-clear').click()
  await expect.poll(() => calls.writes.length).toBe(1)
  expect(calls.writes[0].body).toMatchObject({ bjName: '先保存名称', servTypeId: 11 })
  wait.resolve()
  await expect.poll(() => calls.writes.length).toBe(2)
  expect(calls.writes[1].body).toMatchObject({ bjName: '先保存名称', servTypeId: null })
})

test('整行自动保存不会顺带改写未编辑的两级备注', async ({ page }) => {
  const calls = await mockQuotes(page)
  calls.quotes[0].remark = '  价格说明  '
  calls.lines[0].remark = '  明细备注\n'
  await page.goto(quotePath)
  const row = rowAt(page)
  await button(row, '编辑报价名称').click()
  await field(row, '报价名称').fill('修改名称')
  await button(row, '编辑').click()
  await button(row, '编辑单价').click()
  await field(row, '单价').fill('15')
  await field(row, '单价').press('Enter')
  await expect.poll(() => calls.writes.length).toBe(2)
  expect(calls.writes.map((w) => w.body.remark)).toEqual(['  价格说明  ', '  明细备注\n'])
  expect(calls.writes[1].target).toBe(itemApi + '/51')
})

test('已有时间的日期经抽屉改名和行内编辑后不被改写为零点', async ({ page }) => {
  const calls = await mockQuotes(page)
  const time = '2026-12-01T10:30:00+08:00'
  calls.quotes[0].quoDate = time
  await page.goto(quotePath)
  const row = rowAt(page)
  await button(row, '编辑').click()
  await page.getByRole('button', { name: '编辑报价信息' }).click()
  const dialog = page.getByRole('dialog', { name: '编辑采购报价单' })
  await dialog.getByLabel('报价名称').fill('抽屉只改名称')
  await save(dialog).click()
  await expect(page).toHaveURL(details)
  await button(page, '返回列表').click()
  await button(row, '编辑报价单号').click()
  await field(row, '报价单号').fill('QT-UPDATED')
  await field(row, '报价单号').press('Enter')
  await expect.poll(() => calls.writes.length).toBe(2)
  expect(calls.writes.map((w) => w.body.quoDate)).toEqual([time, time])
})

test('完整明细提交时浏览器后退只返回一层，不重复跳转', async ({ page }) => {
  const calls = await mockQuotes(page)
  await page.goto(quotePath)
  const row = rowAt(page)
  await button(row, '编辑').click()
  await page.getByRole('button', { name: '卡片视图' }).click()
  await button(page, '编辑明细').first().click()
  const dialog = page.getByRole('dialog', { name: '编辑报价明细' })
  await dialog.getByLabel('单价').fill('123.4')
  const wait = Promise.withResolvers()
  calls.wait = wait.promise
  await save(dialog).click()
  await expect.poll(() => calls.writes.length).toBe(1)
  await page.goBack()
  await expect(page).toHaveURL(details + '/items/51/edit')
  wait.resolve()
  await expect(page).toHaveURL(details)
  await page.getByRole('button', { name: '表格编辑' }).click()
  await expect(button(row, '编辑单价')).toHaveText('123.40')
  expect(calls.writes).toHaveLength(1)
})

test('异常明细归属不允许开启编辑、删除或审核，可重新读取', async ({ page }) => {
  const calls = await mockQuotes(page)
  let bad = true
  await page.route('**/finscg/bj-item?*', (r) =>
    bad
      ? r.fulfill({
          json: { code: 0, data: { items: [{ ...calls.lines[0], cgBjInfoId: 2 }], total: 1 } }
        })
      : r.fallback()
  )
  await page.goto(details)
  await expect(page.getByText('报价资料加载失败')).toBeVisible()
  await expect(button(page, '删除明细')).toHaveCount(0)
  await expect(button(page, '提交审核')).toBeDisabled()
  bad = false
  await page.getByText('知道了').click()
  await button(page, '重新加载').click()
  await expect(button(rowAt(page), '编辑单价')).toHaveText('125.25')
  expect(calls.writes).toHaveLength(0)
})

test('列表记录主键重复时阻止两行共享草稿，修复后可原页重试', async ({ page }) => {
  const calls = await mockQuotes(page)
  calls.quotes[1].id = 1
  await page.goto(quotePath)
  await expect(page.getByRole('alert')).toContainText('列表')
  await expect(button(page, '编辑报价名称')).toHaveCount(0)
  calls.quotes[1].id = 2
  await button(page, '重新加载').click()
  await expect(button(rowAt(page, 1), '编辑报价名称')).toBeVisible()
  expect(calls.writes).toHaveLength(0)
})

test('已被筛选移除的行不执行排队的删除', async ({ page }) => {
  const calls = await mockQuotes(page)
  await page.goto(quotePath)
  await field(page, '报价名称').fill('海运')
  await expect.poll(() => calls.searches.at(-1)?.bjName).toBe('海运')
  await expect(rowAt(page, 2)).toHaveCount(0)
  const row = rowAt(page)
  const wait = Promise.withResolvers()
  calls.waitForSearch = wait.promise
  await button(row, '编辑报价名称').click()
  await field(row, '报价名称').fill('海运调价')
  calls.quotes[1].bjName = '已不再匹配'
  await button(rowAt(page, 1), '删除').click()
  await expect(row.getByRole('status')).toBeVisible()
  await page
    .locator('.ant-popconfirm:visible')
    .getByRole('button', { name: /确\s*(定|认)/ })
    .click()
  wait.resolve()
  await expect(rowAt(page, 1)).toHaveCount(0)
  await expect(button(row, '编辑报价名称')).toHaveText('海运调价')
  expect(calls.writes).toHaveLength(1)
  expect(calls.deletes).toHaveLength(0)
})

test('清除操作回读期间子类已被改动，保留回读的新值', async ({ page }) => {
  const calls = await mockQuotes(page)
  await page.goto(quotePath)
  await field(page, '报价名称').fill('海运')
  await expect.poll(() => calls.searches.at(-1)?.bjName).toBe('海运')
  const row = rowAt(page)
  await button(row, '编辑报价名称').click()
  await field(row, '报价名称').fill('海运价格修订')
  const wait = Promise.withResolvers()
  calls.waitForSearch = wait.promise
  await combo(row, '业务子类').hover()
  await row.locator('.ant-select-clear').click()
  await expect.poll(() => calls.searches.length).toBe(3)
  calls.quotes[0].servTypeId = 12
  wait.resolve()
  await expect(row.getByTitle('散装船', { exact: true })).toBeVisible()
  await page.keyboard.press('Escape')
  expect(calls.writes).toHaveLength(1)
})

test('保存失败时继续保留筛选框焦点，用户可以回到报价重试', async ({ page }, info) => {
  const calls = await mockQuotes(page)
  const wait = Promise.withResolvers()
  calls.wait = wait.promise
  calls.fail = true
  await page.goto(quotePath)
  const row = rowAt(page)
  await button(row, '编辑报价名称').click()
  const name = field(row, '报价名称')
  await name.fill('待重试的新报价')
  const filter = field(page, '综合关键字')
  await filter.click()
  await expect(row.getByRole('status')).toBeVisible()
  wait.resolve()
  await expect(row.getByRole('alert')).toContainText('模拟保存失败')
  await expect(filter).toBeFocused()
  await filter.fill('CNY')
  await expect(name).toHaveValue('待重试的新报价')
  await shot(page, 'failure-search-' + info.project.name)
  calls.fail = false
  await row.getByRole('button', { name: /重\s*试/ }).click()
  await expect.poll(() => calls.writes.length).toBe(2)
  await expect(name).toBeFocused()
  expect(calls.writes[1].body.bjName).toBe('待重试的新报价')
  expect(calls.searches).toHaveLength(1)
})

test('远程供应商返回异常列表时不中断编辑，原关键词重试', async ({ page }) => {
  const calls = await mockQuotes(page)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  let attempts = 0
  await page.route('**/base/supplier?*', (r) => {
    const query = new URL(r.request().url()).searchParams
    if (query.get('keyword') === '远洋' && ++attempts === 1)
      return r.fulfill({ json: { code: 0, data: { items: null, total: 1 } } })
    return r.fallback()
  })
  await page.goto(quotePath)
  const row = rowAt(page)
  await button(row, '编辑供应商').click()
  await combo(row, '供应商').fill('远洋')
  await expect(button(page, '加载失败，重试')).toBeVisible()
  await button(page, '加载失败，重试').click()
  await choice(page, 'S043-远洋集运').click()
  await expect.poll(() => calls.writes.at(-1)?.body.supplierId).toBe(43)
  expect(attempts).toBe(2)
  expect(errors).toHaveLength(0)
})

test('主表完整编辑失败时后退保留输入，重试成功只退回详情', async ({ page }, info) => {
  const calls = await mockQuotes(page)
  if (info.project.name !== 'desktop')
    await page.setViewportSize({ width: info.project.name === 'mobile' ? 390 : 320, height: 844 })
  await page.goto(details)
  await page.getByRole('button', { name: '编辑报价信息' }).click()
  const dialog = page.getByRole(info.project.name === 'desktop' ? 'dialog' : 'region', {
    name: '编辑采购报价单',
    exact: true
  })
  const name = dialog.getByLabel('报价名称')
  await name.fill('失败后继续保存')
  const wait = Promise.withResolvers()
  calls.wait = wait.promise
  calls.fail = true
  await save(dialog).click()
  await expect.poll(() => calls.writes.length).toBe(1)
  await page.goBack()
  await expect(page).toHaveURL(details + '/edit')
  wait.resolve()
  await expect(page.getByText('模拟保存失败')).toBeVisible()
  await page.getByText('知道了').click()
  await expect(name).toHaveValue('失败后继续保存')
  calls.fail = false
  await save(dialog).click()
  await expect(page).toHaveURL(details)
  await expect(page.getByRole('heading', { name: '失败后继续保存' })).toBeVisible()
  expect(calls.writes).toHaveLength(2)
})

test('送审缺少业务子类字段时保持草稿并提示补全', async ({ page }) => {
  const calls = await mockQuotes(page)
  delete calls.quotes[0].servTypeId
  await page.goto(details)
  await button(page, '提交审核').click()
  await expect(page.getByText(/补全报价资料|数据不完整/)).toBeVisible()
  expect(calls.writes).toHaveLength(0)
})

test('报价模板缺少业务子类数据时不会误清已有子类', async ({ page }) => {
  const calls = await mockQuotes(page)
  delete calls.templates[1].servTypeId
  await page.goto(quotePath)
  const row = rowAt(page)
  await button(row, '编辑报价模板').click()
  const option = page
    .locator('.ant-select-dropdown:visible .ant-select-item-option')
    .filter({ hasText: '散货基础模板' })
  await expect(option).toHaveClass(/disabled/)
  await page.keyboard.press('Escape')
  await expect(button(row, '编辑业务子类')).toHaveText('集装箱')
  expect(calls.writes).toHaveLength(0)
})

test('明细总数和实际内容矛盾时不解锁模板或业务类型', async ({ page }) => {
  const calls = await mockQuotes(page)
  await page.route(
    '**/finscg/bj-item?*',
    (r) => r.fulfill({ json: { code: 0, data: { items: [calls.lines[0]], total: 0 } } }),
    { times: 1 }
  )
  await page.goto(quotePath)
  const row = rowAt(page)
  await button(row, '编辑业务类型').click()
  await expect(button(page, '加载失败，重试')).toBeVisible()
  await expect(choice(page, '陆运')).toHaveCount(0)
  await button(page, '加载失败，重试').click()
  await expect(combo(row, '业务类型')).toBeDisabled()
  expect(calls.writes).toHaveLength(0)
})

test('切回保存失败的原格继续修改会取消筛选计时器', async ({ page }) => {
  const calls = await mockQuotes(page)
  calls.fail = true
  await page.clock.install({ time: new Date('2026-01-01T00:00:00') })
  await page.goto(quotePath)
  const row = rowAt(page)
  await button(row, '编辑报价名称').click()
  const name = field(row, '报价名称')
  await name.fill('保留之前的输入')
  await name.press('Enter')
  await expect(row.getByRole('alert')).toBeVisible()
  calls.fail = false
  await page.clock.pauseAt(new Date('2026-01-01T00:01:00'))
  await field(page, '综合关键字').fill('CNY')
  await name.click()
  await name.fill('尚未输入完')
  await page.clock.runFor(500)
  await page.clock.resume()
  await expect(name).toBeFocused()
  expect(calls.writes).toHaveLength(1)
  expect(calls.searches).toHaveLength(1)
  await name.press('Escape')
})

test('新增后详情先返回，不取消或重复发起列表同步', async ({ page }) => {
  const calls = await mockQuotes(page)
  const wait = Promise.withResolvers()
  await page.route('**/finscg/bj-info', (r) => {
    const input = r.request().postDataJSON()
    calls.quotes.unshift({ ...input, id: 22, statuss: '草稿' })
    calls.waitForSearch = wait.promise
    return r.fulfill({ json: { code: 0, data: 22 } })
  })
  await page.goto(quotePath)
  await expect(rowAt(page)).toBeVisible()
  await page.locator('[data-action=create]').click()
  const form = page.getByRole('dialog', { name: '新增采购报价单' })
  await form.getByRole('combobox', { name: '供应商' }).click()
  await choice(page, 'S041-启航国际物流').click()
  await combo(form, '报价模板').click()
  await choice(page, '海运进口标准模板').click()
  await form.getByLabel('报价名称').fill('新增回读')
  await save(form).click()
  await expect(page.getByRole('heading', { name: '新增回读' })).toBeVisible()
  await expect(page.getByText('暂无报价明细')).toBeVisible()
  wait.resolve()
  await button(page, '返回列表').click()
  await expect(button(rowAt(page), '编辑报价名称')).toHaveText('新增回读')
  expect(calls.searches).toHaveLength(2)
})

test('下拉选择已提交后马上跳转其他报价页，失败保留供应商并能撤销', async ({ page }, info) => {
  const calls = await mockQuotes(page)
  const wait = Promise.withResolvers()
  calls.wait = wait.promise
  calls.fail = true
  await page.goto(quotePath)
  const row = rowAt(page)
  await button(row, '编辑供应商').click()
  await choice(page, 'S042-海洲供应链').click()
  await expect(row.getByRole('status')).toBeVisible()
  await page.getByRole('menuitem', { name: '采购报价模板' }).click()
  await expect(page).toHaveURL(quotePath)
  wait.resolve()
  await expect(row.getByRole('alert')).toContainText('模拟保存失败')
  await expect(row.getByTitle('S042-海洲供应链')).toBeVisible()
  await shot(page, 'supplier-error-' + info.project.name)
  await button(row, '放弃').click()
  await expect(button(row, '编辑供应商')).toHaveText('S041-启航国际物流')
  await page.getByRole('menuitem', { name: '采购报价模板' }).click()
  await expect(page).toHaveURL('/finscg/bj-tpl-info')
  await expect(button(row, '编辑模板名称')).toBeVisible()
  expect(calls.writes).toHaveLength(1)
})
