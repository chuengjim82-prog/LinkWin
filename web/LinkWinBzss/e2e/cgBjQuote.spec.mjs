import { test, expect } from '@playwright/test'
import { button, choice, field, rowAt } from './cgBjTemplateFixture.mjs'
import {
  infoApi,
  itemApi,
  mockQuotes,
  quotePath,
  combo,
  prepareQuoteTable,
  shot as capture
} from './cgBjQuoteFixture.mjs'

const date = (row, name) => row.locator('input[type=date][aria-label="' + name + '"]')

test.beforeEach(prepareQuoteTable)

test.describe('采购报价单行内编辑', () => {
  test('主表逐格自动保存，保留数字状态和原时间，供应商独立远程搜索', async ({ page }, testInfo) => {
    const calls = await mockQuotes(page)
    await page.goto(quotePath)
    const row = rowAt(page)
    await expect(button(row, '编辑供应商')).toHaveText('S041-启航国际物流')
    await button(row, '编辑报价单号').click()
    const code = field(row, '报价单号')
    await expect(code).toBeFocused()
    await expect(combo(row, '业务类型')).toBeDisabled()
    expect(calls.reads[0].get('cgBjInfoId')).toBe('1')
    expect(calls.reads[0].get('size')).toBe('1')
    await expect(row.getByText('草稿')).toBeVisible()
    await expect(button(row, '编辑状态')).toHaveCount(0)
    await code.fill('BJ-SEA-008')
    await code.press('Tab')
    const name = field(row, '报价名称')
    await expect(name).toBeFocused()
    expect(calls.writes).toEqual([
      {
        target: infoApi + '/1',
        body: {
          bjCode: 'BJ-SEA-008',
          bjName: '海运进口到港报价',
          supplierId: 41,
          cgBjTplId: 1,
          servKindId: 1,
          servTypeId: 11,
          settType: 'Ticket',
          currency: 'CNY',
          statusi: 1,
          quoDate: '2026-12-01T10:30:00',
          begDate: '2026-12-01T00:00:00',
          endDate: '2026-12-31T00:00:00',
          remark: '按实际计费'
        }
      }
    ])
    await name.fill('海运进口协议价')
    await name.press('Enter')
    await expect.poll(() => calls.writes.length).toBe(2)
    await expect(name).toBeFocused()
    await capture(page, 'quote-list-' + testInfo.project.name)
    await name.press('Enter')
    const supplier = combo(row, '供应商')
    await supplier.click()
    await supplier.fill('远洋')
    await choice(page, 'S043-远洋集运').click()
    await expect.poll(() => calls.writes.length).toBe(3)
    await expect(name).toBeEnabled()
    expect(calls.writes.at(-1).body).toMatchObject({
      supplierId: 43,
      bjName: '海运进口协议价',
      bjCode: 'BJ-SEA-008'
    })
    expect(calls.suppliers.some((q) => q.get('keyword') === '远洋')).toBeTruthy()
    await supplier.press('Escape')
    await expect(button(row, '编辑供应商')).toHaveText('S043-远洋集运')
    expect(calls.searches).toHaveLength(1)
    expect(calls.reads).toHaveLength(1)
    await button(rowAt(page, 2), '编辑报价名称').click()
    const pending = field(rowAt(page, 2), '报价名称')
    await pending.fill('待审核的报价')
    await pending.blur()
    await expect.poll(() => calls.writes.at(-1).body.statusi).toBe(2)
    expect(calls.writes.at(-1).body).not.toHaveProperty('statuss')
  })

  test('报价模板联动与类型锁定，未确认明细前禁用跨类型模板', async ({ page }) => {
    const calls = await mockQuotes(page)
    const wait = Promise.withResolvers()
    calls.waitForItems = wait.promise
    await page.goto(quotePath)
    const row = rowAt(page)
    await button(row, '编辑报价模板').click()
    await expect(page.getByText('加载中…').first()).toBeVisible()
    await expect(choice(page, 'CG-003 - 陆运整车模板')).toHaveCount(0)
    wait.resolve()
    const road = page
      .locator('.ant-select-dropdown:visible .ant-select-item-option')
      .filter({ hasText: '陆运整车模板' })
    await expect(road).toHaveClass(/disabled/)
    await choice(page, 'CG-002 - 散货基础模板').click()
    await expect.poll(() => calls.writes.length).toBe(1)
    expect(calls.writes[0].body).toMatchObject({ cgBjTplId: 2, servKindId: 1, servTypeId: 12 })
    await expect(combo(row, '业务类型')).toBeDisabled()
    await expect(row.getByText('散装船', { exact: true })).toBeVisible()
    const next = rowAt(page, 1)
    await button(next, '编辑报价模板').click()
    await choice(page, 'CG-003 - 陆运整车模板').click()
    await expect.poll(() => calls.writes.length).toBe(2)
    expect(calls.writes[1].body).toMatchObject({ cgBjTplId: 3, servKindId: 2, servTypeId: 13 })
    await combo(next, '业务类型').click()
    await choice(page, '海运').click()
    await expect.poll(() => calls.writes.length).toBe(3)
    expect(calls.writes[2].body).toMatchObject({ servKindId: 1, servTypeId: null })
    await combo(next, '业务子类').click()
    await choice(page, '集装箱').click()
    await expect.poll(() => calls.writes.at(-1).body.servTypeId).toBe(11)
    expect(calls.reads).toHaveLength(2)
  })

  test('结算值保持文本编码，三个日期按日保存，备注换行与撤销', async ({ page }, testInfo) => {
    const calls = await mockQuotes(page)
    await page.goto(quotePath)
    const row = rowAt(page)
    await button(row, '编辑结算类型').click()
    await choice(page, '月结').click()
    await expect.poll(() => calls.writes.at(-1)?.body.settType).toBe('Moon')
    await combo(row, '结算币种').click()
    await choice(page, 'USD - 美元').click()
    await expect.poll(() => calls.writes.at(-1).body.currency).toBe('USD')
    const quoted = date(row, '报价日期')
    const begin = date(row, '开始日期')
    const end = date(row, '结束日期')
    await quoted.click()
    await expect(quoted).toHaveValue('2026-12-01')
    await quoted.fill('2026-12-02')
    await quoted.press('Tab')
    await expect(begin).toBeFocused()
    await begin.fill('2026-12-05')
    await begin.press('Tab')
    await expect(end).toBeFocused()
    await end.fill('')
    await end.press('Enter')
    await expect(row.getByRole('alert')).toContainText('结束日期')
    expect(calls.writes).toHaveLength(4)
    await end.fill('2027-01-31')
    await end.press('Tab')
    const note = field(row, '备注')
    await expect(note).toBeFocused()
    await note.fill('首票优惠')
    await note.press('Shift+Enter')
    await note.pressSequentially('ABC')
    await note.press('Enter')
    await expect.poll(() => calls.writes.length).toBe(6)
    await expect(note).toBeFocused()
    expect(calls.writes.at(-1).body).toMatchObject({
      settType: 'Moon',
      currency: 'USD',
      quoDate: '2026-12-02T00:00:00',
      begDate: '2026-12-05T00:00:00',
      endDate: '2027-01-31T00:00:00',
      remark: '首票优惠\nABC'
    })
    await capture(page, 'quote-dates-' + testInfo.project.name)
    await note.fill('未提交')
    await note.press('Escape')
    await expect(button(row, '编辑备注')).toContainText('首票优惠')
    expect(calls.writes).toHaveLength(6)
    expect(calls.searches).toHaveLength(1)
  })
})

test.describe('采购报价明细行内编辑', () => {
  test('明细保存串行接续、关联单位补填和完整请求字段', async ({ page }, testInfo) => {
    const calls = await mockQuotes(page)
    await page.goto(quotePath + '/1')
    const row = rowAt(page)
    await button(row, '编辑单价').click()
    const price = field(row, '单价')
    await expect(price).toBeFocused()
    await capture(page, 'quote-items-' + testInfo.project.name)
    await price.fill('129.355')
    const wait = Promise.withResolvers()
    calls.wait = wait.promise
    await field(row, '税率').click()
    await expect(row.getByRole('status')).toHaveText('保存中')
    await expect(button(rowAt(page, 1), '编辑单价')).toBeDisabled()
    await expect(field(row, '税率')).toBeDisabled()
    wait.resolve()
    await expect(field(row, '税率')).toBeFocused()
    await field(row, '税率').fill('0.13')
    await field(row, '税率').press('Tab')
    const taxed = row.getByRole('switch', { name: '含税' })
    await expect(taxed).toBeFocused()
    await taxed.click()
    await expect.poll(() => calls.writes.length).toBe(3)
    await expect(price).toBeEnabled()
    expect(calls.writes.at(-1)).toEqual({
      target: itemApi + '/51',
      body: {
        cgBjInfoId: 1,
        servNameId: 21,
        feeItemId: 31,
        unit: '票',
        begQty: 0,
        endQty: 10,
        price: 129.355,
        currency: 1,
        taxRate: 0.13,
        isPayOn: false,
        withTax: true,
        remark: '按实际计费'
      }
    })
    await combo(row, '产品服务').click()
    await expect(choice(page, '销售专用')).toHaveCount(0)
    await choice(page, '海运派送').click()
    await combo(row, '费用项目').click()
    await choice(page, '运输费').click()
    await expect(field(row, '单位')).toHaveValue('车')
    await expect.poll(() => calls.writes.length).toBe(5)
    await combo(row, '费用项目').click()
    await choice(page, '装卸费').click()
    await expect(row.getByRole('alert')).toContainText('补填单位')
    await expect(field(row, '单位')).toBeFocused()
    expect(calls.writes).toHaveLength(5)
    await capture(page, 'quote-unit-' + testInfo.project.name)
    await field(row, '单位').fill('箱')
    await field(row, '单位').press('Enter')
    await expect.poll(() => calls.writes.length).toBe(6)
    expect(calls.writes.at(-1).body).toMatchObject({
      cgBjInfoId: 1,
      servNameId: 22,
      feeItemId: 33,
      unit: '箱',
      price: 129.355,
      withTax: true
    })
    expect(calls.reads).toHaveLength(1)
  })

  test('提交审核只在明细保存成功后执行，更新草稿页签及详情状态', async ({ page }) => {
    const calls = await mockQuotes(page)
    await page.goto(quotePath)
    await page.getByRole('tab', { name: '草稿' }).click()
    await expect.poll(() => calls.searches.at(-1)?.statusi).toBe(1)
    await button(rowAt(page), '查看明细').click()
    await page.waitForURL(quotePath + '/1')
    const row = rowAt(page)
    await button(row, '编辑单价').click()
    const price = field(row, '单价')
    await price.fill('0')
    const wait = Promise.withResolvers()
    calls.wait = wait.promise
    const review = page.getByRole('button', { name: /提交审核/ })
    await review.click()
    await expect(row.getByRole('status')).toHaveText('保存中')
    await expect(review).toBeDisabled()
    await expect(button(rowAt(page, 1), '删除明细')).toBeDisabled()
    await expect(button(rowAt(page, 1), '编辑明细')).toBeDisabled()
    expect(calls.writes).toHaveLength(1)
    wait.resolve()
    await expect(review).toHaveCount(0)
    await expect(page.getByText('待审核', { exact: true }).filter({ visible: true })).toBeVisible()
    expect(calls.writes.map(({ target }) => target)).toEqual([itemApi + '/51', infoApi + '/1'])
    expect(calls.writes[0].body.price).toBe(0)
    expect(calls.writes[1].body).toMatchObject({ statusi: 2, quoDate: '2026-12-01T10:30:00' })
    await button(page, '返回列表').click()
    await expect(button(rowAt(page), '编辑报价单号')).toHaveText('BJ-SEA-002')
    await expect(page.getByRole('tab', { name: '草稿' })).toHaveAttribute('aria-selected', 'true')
    expect(calls.searches.at(-1).statusi).toBe(1)
  })

  test('送审响应前不返回旧列表，成功后行内保存沿用待审核状态', async ({ page }) => {
    const calls = await mockQuotes(page)
    await page.goto(quotePath)
    await button(rowAt(page), '查看明细').click()
    const wait = Promise.withResolvers()
    calls.wait = wait.promise
    await button(page, '提交审核').click()
    await expect.poll(() => calls.writes.length).toBe(1)
    await button(page, '返回列表').click()
    await expect(page).toHaveURL(quotePath + '/1')
    wait.resolve()
    await expect(page).toHaveURL(quotePath)
    const row = rowAt(page)
    await expect(row.getByText('待审核')).toBeVisible()
    await button(row, '编辑报价名称').click()
    const name = field(row, '报价名称')
    await name.fill('第二次修改')
    await name.press('Enter')
    await expect.poll(() => calls.writes.length).toBe(2)
    expect(calls.writes[1].body).toMatchObject({ statusi: 2, quoDate: '2026-12-01T10:30:00' })
    expect(calls.searches).toHaveLength(1)
  })

  test('保存失败阻止审核、返回和打开抽屉，重试后继续完整编辑', async ({ page }, testInfo) => {
    const calls = await mockQuotes(page)
    calls.fail = true
    await page.goto(quotePath + '/1')
    const row = rowAt(page)
    await button(row, '编辑单价').click()
    await field(row, '单价').fill('260.5')
    await button(page, '提交审核').click()
    await expect(row.getByRole('alert')).toContainText('模拟保存失败')
    await expect(field(row, '单价')).toHaveValue('260.5')
    await expect(field(row, '单价')).toBeFocused()
    await capture(page, 'quote-error-' + testInfo.project.name)
    await button(page, '返回列表').click()
    await page.getByRole('button', { name: '编辑报价信息' }).click()
    await button(page, '提交审核').click()
    await expect(page).toHaveURL(quotePath + '/1')
    await expect(field(row, '单价')).toHaveValue('260.5')
    expect(calls.writes).toHaveLength(1)
    calls.fail = false
    await row.getByRole('button', { name: /重\s*试/ }).click()
    await expect.poll(() => calls.writes.length).toBe(2)
    await expect(field(row, '单价')).toBeEnabled()
    await button(row, '编辑明细').click()
    const dialog = page.getByRole('dialog', { name: '编辑报价明细' })
    await expect(dialog.getByLabel('单价')).toHaveValue('260.500')
    await dialog.getByLabel('单位').fill('柜')
    await dialog.getByRole('button', { name: /^保\s*存$/ }).click()
    await expect(button(row, '编辑单位')).toHaveText('柜')
    expect(calls.reads).toHaveLength(1)
    expect(calls.writes.map(({ target }) => target)).toEqual(Array(3).fill(itemApi + '/51'))
  })
})

test.describe('采购报价行内编辑的边界处理', () => {
  test('第二页改值保留位置，修改当前关键词匹配的结算币种后核对列表', async ({ page }) => {
    const calls = await mockQuotes(page, 90)
    await page.goto(quotePath)
    await field(page, '综合关键字').fill('CNY')
    await expect.poll(() => calls.searches.at(-1)?.keyword).toBe('CNY')
    await page.locator('.ant-pagination-next').click()
    const row = rowAt(page, 16)
    await expect(button(row, '编辑报价单号')).toHaveText('BJ-SEA-073')
    await row.scrollIntoViewIfNeeded()
    const top = () =>
      page.locator('main .ant-table-wrapper').evaluate((table) => table.parentElement.scrollTop)
    const before = await top()
    expect(before).toBeGreaterThan(0)
    const count = calls.searches.length
    await button(row, '编辑供应商').click()
    await choice(page, 'S042-海洲供应链').click()
    await expect.poll(() => calls.writes.at(-1)?.body.supplierId).toBe(42)
    await expect(combo(row, '供应商')).toBeEnabled()
    expect(calls.searches).toHaveLength(count)
    expect(await top()).toBe(before)
    await combo(row, '结算币种').click()
    await choice(page, 'USD - 美元').click()
    await expect(button(row, '编辑报价单号')).toHaveText('BJ-SEA-075')
    expect(calls.writes[1].body).toMatchObject({ supplierId: 42, currency: 'USD' })
    expect(calls.searches).toHaveLength(count + 1)
    expect(calls.searches.at(-1)).toMatchObject({ page: 2, size: 20, keyword: 'CNY' })
    expect(await top()).toBe(before)
  })

  test('供应商筛选、移出当前页和清空结果后没有残留草稿', async ({ page }) => {
    const calls = await mockQuotes(page)
    await page.goto(quotePath)
    await combo(page, '供应商').click()
    await choice(page, 'S041-启航国际物流').click()
    await page.locator('[data-action="query"]').click()
    await expect.poll(() => calls.searches.at(-1)?.supplierId).toBe(41)
    await button(rowAt(page), '编辑供应商').click()
    await choice(page, 'S042-海洲供应链').click()
    await expect(rowAt(page)).toHaveCount(0)
    expect(calls.writes).toHaveLength(1)
    expect(calls.searches.at(-1).supplierId).toBe(41)
    await page.getByRole('button', { name: /^重\s*置$/ }).click()
    await expect(button(rowAt(page), '编辑供应商')).toHaveText('S042-海洲供应链')
    expect(calls.writes).toHaveLength(1)
  })

  test('明细检查失败时可重试，不能用切换模板来绕过类型锁定', async ({ page }) => {
    const calls = await mockQuotes(page)
    let checks = 0
    await page.route('**/finscg/bj-items?*', (route) => {
      checks++
      if (checks === 1) return route.fulfill({ json: { code: 400, message: '暂不能检查明细' } })
      return route.fallback()
    })
    await page.goto(quotePath)
    const row = rowAt(page)
    await button(row, '编辑报价模板').click()
    await expect(choice(page, 'CG-003 - 陆运整车模板')).toHaveCount(0)
    await button(page, '加载失败，重试').click()
    await expect(combo(row, '业务类型')).toBeDisabled()
    await choice(page, 'CG-002 - 散货基础模板').click()
    await expect.poll(() => calls.writes.length).toBe(1)
    expect(calls.writes[0].body).toMatchObject({ servKindId: 1, servTypeId: 12 })
    expect(checks).toBe(2)
  })

  test('主表缺少状态、明细缺少开关值时不发整行更新', async ({ page }) => {
    const calls = await mockQuotes(page)
    delete calls.quotes[0].statusi
    delete calls.lines[0].withTax
    await page.goto(quotePath)
    const row = rowAt(page)
    await button(row, '编辑报价名称').click()
    const name = field(row, '报价名称')
    await name.fill('保留名称')
    await name.press('Enter')
    await expect(row.getByRole('alert')).toContainText('数据不完整')
    await expect(name).toHaveValue('保留名称')
    await button(row, '放弃').click()
    await button(row, '查看明细').click()
    await button(row, '编辑单价').click()
    await field(row, '单价').fill('30')
    await field(row, '单价').press('Enter')
    await expect(row.getByRole('alert')).toContainText('数据不完整')
    expect(calls.writes).toHaveLength(0)
  })

  test('失败阻止跨行和菜单跳转，跨过 767 像素保留草稿，重试后走手机原流程', async ({
    page
  }, testInfo) => {
    const calls = await mockQuotes(page)
    const boundary = { width: 768, height: 900 }
    await page.setViewportSize(boundary)
    await page.goto(quotePath)
    const row = rowAt(page)
    await button(row, '编辑报价名称').click()
    const name = field(row, '报价名称')
    await name.fill('更新报价名称')
    calls.fail = true
    await button(rowAt(page, 1), '编辑报价名称').click()
    await expect(row.getByRole('alert')).toContainText('模拟保存失败')
    await page.getByRole('menuitem', { name: '首页' }).click()
    await expect(page).toHaveURL(quotePath)
    expect(calls.writes).toHaveLength(1)
    await page.setViewportSize({ width: 767, height: 900 })
    const carry = page.getByRole('group', { name: '未保存的修改' })
    await expect(field(carry, '报价名称')).toHaveValue('更新报价名称')
    await page.setViewportSize(boundary)
    await expect(name).toHaveValue('更新报价名称')
    calls.fail = false
    await row.getByRole('button', { name: /重\s*试/ }).click()
    await expect(name).toBeFocused()
    await button(row, '查看明细').click()
    await expect(page.getByRole('heading', { name: '更新报价名称' })).toBeVisible()
    await button(row, '编辑单价').click()
    await field(row, '单价').fill('65.5')
    calls.fail = true
    await page.goBack()
    await expect(row.getByRole('alert')).toContainText('模拟保存失败')
    await expect(page).toHaveURL(quotePath + '/1')
    const width = testInfo.project.name === 'narrow' ? 320 : 390
    await page.setViewportSize({ width, height: 844 })
    await expect(field(carry, '单价')).toHaveValue('65.5')
    calls.fail = false
    await carry.getByRole('button', { name: /重\s*试/ }).click()
    await expect(carry).toBeHidden()
    await expect(page.getByText('65.50', { exact: true })).toBeVisible()
    await expect(page.getByRole('table')).toHaveCount(0)
    await capture(page, 'quote-phone-' + testInfo.project.name)
    await button(page, '编辑明细').first().click()
    await expect(page).toHaveURL(quotePath + '/1/items/51/edit')
    await expect(page.getByLabel('单价')).toHaveValue('65.500')
    expect(calls.writes).toHaveLength(4)
  })
})

test('采购报价供应商搜索可原地重试，编辑其他字段时不逐行查供应商', async ({ page }) => {
  const calls = await mockQuotes(page)
  let attempts = 0
  await page.route('**/base/supplier?*', (route) => {
    const q = new URL(route.request().url()).searchParams
    if (q.get('keyword') === '远洋' && ++attempts === 1)
      return route.fulfill({ json: { code: 500, message: '远程搜索失败' } })
    return route.fallback()
  })
  await page.goto(quotePath)
  const row = rowAt(page)
  await expect(button(row, '编辑供应商')).toHaveText('S041-启航国际物流')
  await button(row, '编辑报价名称').click()
  await expect(combo(row, '业务类型')).toBeDisabled()
  expect(calls.suppliers.filter((q) => q.has('ids'))).toHaveLength(1)
  await combo(row, '供应商').click()
  await combo(row, '供应商').fill('远洋')
  await button(page, '加载失败，重试').click()
  await choice(page, 'S043-远洋集运').click()
  await expect.poll(() => calls.writes.at(-1)?.body.supplierId).toBe(43)
  expect(attempts).toBe(2)
  expect(calls.searches).toHaveLength(1)
})

test('采购报价删除期间阻止编辑和送审，成功后仅移除对应明细', async ({ page }) => {
  const calls = await mockQuotes(page)
  const wait = Promise.withResolvers()
  calls.waitForDelete = wait.promise
  await page.goto(quotePath + '/1')
  const row = rowAt(page)
  await button(row, '删除明细').click()
  await page
    .locator('.ant-popconfirm:visible')
    .getByRole('button', { name: /确\s*(定|认)/ })
    .click()
  await expect.poll(() => calls.deletes.length).toBe(1)
  await expect(button(page, '提交审核')).toBeDisabled()
  await expect(button(rowAt(page, 1), '编辑单价')).toBeDisabled()
  wait.resolve()
  await expect(button(row, '编辑费用项目')).toHaveText('运输费')
  await expect(button(page, '提交审核')).toBeEnabled()
  await expect(page.getByText('1 项', { exact: true })).toBeVisible()
  expect(calls.deletes).toEqual([itemApi + '/51'])
  expect(calls.reads).toHaveLength(1)
  expect(calls.writes).toHaveLength(0)
})

test('采购报价送审被拒绝时留在详情，已保存的明细不会重复提交', async ({ page }) => {
  const calls = await mockQuotes(page)
  await page.goto(quotePath + '/1')
  const row = rowAt(page)
  await button(row, '编辑单价').click()
  await field(row, '单价').fill('120')
  await field(row, '单价').press('Enter')
  await expect.poll(() => calls.writes.length).toBe(1)
  await expect(field(row, '单价')).toBeFocused()
  const wait = Promise.withResolvers()
  calls.wait = wait.promise
  calls.fail = true
  await button(page, '提交审核').click()
  await expect.poll(() => calls.writes.length).toBe(2)
  await button(page, '返回列表').click()
  wait.resolve()
  await expect(page.getByText('模拟保存失败')).toBeVisible()
  await page.getByText('知道了').click()
  await expect(page).toHaveURL(quotePath + '/1')
  await expect(button(row, '编辑单价')).toHaveText('120.00')
  calls.fail = false
  await button(page, '提交审核').click()
  await expect(page.getByText('待审核', { exact: true })).toBeVisible()
  expect(calls.writes.map((w) => w.target)).toEqual([
    itemApi + '/51',
    infoApi + '/1',
    infoApi + '/1'
  ])
})
