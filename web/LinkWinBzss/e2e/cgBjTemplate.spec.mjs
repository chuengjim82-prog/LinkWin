import { test, expect } from '@playwright/test'

import {
  path,
  infoApi,
  itemApi,
  choice,
  rowAt,
  field,
  button,
  mockTemplates
} from './cgBjTemplateFixture.mjs'

async function expectBetweenFixedColumns(input) {
  await expect
    .poll(() =>
      input.evaluate((node) => {
        const row = node.closest('tr')
        const rect = node.getBoundingClientRect()
        const start = row.cells[0].getBoundingClientRect().right
        const end = row.cells[row.cells.length - 1].getBoundingClientRect().left
        return rect.left >= start && rect.right <= end
      })
    )
    .toBe(true)
}

async function capture(page, name) {
  if (process.env.LW_SCREENSHOTS)
    await page.screenshot({ path: process.env.LW_SCREENSHOTS + '/' + name + '.png' })
}

test.describe('采购报价模板行内编辑', () => {
  test.beforeEach(async ({ page }, testInfo) => {
    if (page.viewportSize().width < 768)
      await page.setViewportSize({
        width: testInfo.project.name === 'narrow' ? 768 : 1024,
        height: 844
      })
    if (testInfo.project.name === 'narrow') await page.emulateMedia({ colorScheme: 'dark' })
  })

  test('主表逐格提交、键盘切换与业务类型锁定', async ({ page }, testInfo) => {
    const calls = await mockTemplates(page)
    await page.goto(path)
    const row = rowAt(page)
    await button(row, '编辑模板单号').click()
    const code = field(row, '模板单号')
    await expect(code).toBeFocused()
    await expect(row.getByRole('combobox', { name: '业务类型' })).toBeDisabled()
    expect(calls.reads.at(-1).get('size')).toBe('1')
    const name = field(row, '模板名称')
    await code.fill('CG-100')
    await code.press('Tab')
    await expect(name).toBeFocused()
    await expectBetweenFixedColumns(name)
    expect(calls.writes).toEqual([
      {
        target: infoApi + '/1',
        body: {
          bjCode: 'CG-100',
          bjName: '海运进口标准模板',
          servKindId: 1,
          servTypeId: 11,
          servNameId: 21,
          isActived: true,
          remark: '整箱到港'
        }
      }
    ])
    await name.fill('新的模板名称')
    await name.press('Enter')
    await expect(name).toBeFocused()
    await expect.poll(() => calls.writes.length).toBe(2)
    await expect(name).toBeEnabled()
    await name.press('Enter')
    await name.fill('未提交的草稿')
    await name.press('Escape')
    await expect(row.getByText('新的模板名称')).toBeVisible()
    expect(calls.writes).toHaveLength(2)
    expect(calls.searches).toHaveLength(1)
    await button(row, '编辑业务子类').click()
    await choice(page, '散装船').click()
    await expect.poll(() => calls.writes.length).toBe(3)
    await expect(name).toBeEnabled()
    expect(calls.writes.at(-1).body).toMatchObject({
      bjCode: 'CG-100',
      bjName: '新的模板名称',
      servTypeId: 12
    })
    await capture(page, testInfo.project.name + '-templates')
    await button(rowAt(page, 1), '编辑业务类型').click()
    await choice(page, '陆运').click()
    await choice(page, '陆运服务').click()
    await expect.poll(() => calls.writes.length).toBe(4)
    expect(calls.writes.at(-1).body).toMatchObject({
      servKindId: 2,
      servTypeId: null,
      servNameId: 24
    })
    await rowAt(page, 1).getByRole('combobox', { name: '业务子类' }).click()
    await choice(page, '整车').click()
    await expect.poll(() => calls.writes.at(-1).body.servTypeId).toBe(13)
  })

  test('明细慢请求锁住下一格，成功后转移焦点且不覆盖前值', async ({ page }, testInfo) => {
    const calls = await mockTemplates(page)
    await page.goto(path + '/1')
    const row = rowAt(page)
    await button(row, '编辑单价').click()
    const price = field(row, '单价')
    const tax = field(row, '税率')
    await expect(price).toBeFocused()
    const { promise, resolve } = Promise.withResolvers()
    calls.wait = promise
    await price.fill('136.125')
    await tax.click()
    await expect(row.getByRole('status')).toHaveText('保存中')
    await expect(tax).toBeDisabled()
    await expect(button(rowAt(page, 1), '编辑单价')).toBeDisabled()
    expect(calls.writes).toHaveLength(1)
    resolve()
    await expect(tax).toBeFocused()
    await tax.fill('0.13')
    // 列顺序为 含税 -> VAT，从税率回退一格验证含税开关焦点与提交。
    await tax.press('Shift+Tab')
    await expect(row.getByRole('switch', { name: '含税' })).toBeFocused()
    await row.getByRole('switch', { name: '含税' }).click()
    await expect.poll(() => calls.writes.length).toBe(3)
    await expect(price).toBeEnabled()
    expect(calls.writes.at(-1)).toEqual({
      target: itemApi + '/51',
      body: {
        cgBjTplId: 1,
        feeItemId: 31,
        unit: '票',
        recMethod: 2,
        priceMode: 2,
        tiers: [],
        price: 136.125,
        currency: 'CNY',
        taxRate: 0.13,
        withTax: true,
        remark: '按实际计费'
      }
    })
    await price.click()
    await expectBetweenFixedColumns(price)
    await capture(page, testInfo.project.name + '-items')
    await price.fill('0')
    await price.blur()
    await expect(row.getByText('0.00', { exact: true })).toBeVisible()
    expect(calls.writes.at(-1).body.price).toBe(0)
    expect(calls.reads).toHaveLength(1)
  })

  test('费用项目和单位始终只读', async ({ page }) => {
    const calls = await mockTemplates(page)
    await page.goto(path + '/1')
    const row = rowAt(page)
    await expect(row.getByText('票', { exact: true })).toBeVisible({ timeout: 15000 })
    await expect(row.getByRole('button', { name: /编辑费用项目|编辑单位/ })).toHaveCount(0)
    await button(row, '编辑税率').click()
    await expect(field(row, '税率')).toBeFocused()
    await expect(row.getByRole('combobox', { name: '费用项目' })).toHaveCount(0)
    await expect(field(row, '单位')).toHaveCount(0)
    expect(calls.writes).toHaveLength(0)
  })
  test('筛选结果及时同步，查询前先处理错误', async ({ page }) => {
    const calls = await mockTemplates(page)
    await page.goto(path)
    await page.getByRole('tab', { name: '启用', exact: true }).click()
    const row = rowAt(page)
    await expect.poll(() => calls.searches.at(-1).isActived).toBe(true)
    await row.getByRole('switch', { name: '启用' }).click()
    await expect(row.getByText('CG-002')).toBeVisible()
    expect(calls.writes).toHaveLength(1)
    expect(calls.writes[0].body.isActived).toBe(false)
    expect(calls.searches.at(-1).isActived).toBe(true)
    await button(row, '编辑模板名称').click()
    const name = field(row, '模板名称')
    await name.fill('  ')
    await name.press('Tab')
    await expect(row.getByRole('alert')).toContainText('请填写模板名称')
    const count = calls.searches.length
    await page.getByRole('tab', { name: '全部', exact: true }).click()
    await page.locator('[data-action="query"]').click()
    await expect(page.getByRole('tab', { name: '启用', exact: true })).toHaveAttribute(
      'aria-selected',
      'true'
    )
    await expect(name).toHaveValue('  ')
    await button(row, '放弃').click()
    expect(calls.writes).toHaveLength(1)
    expect(calls.searches).toHaveLength(count)
    await page.getByRole('tab', { name: '全部', exact: true }).click()
    await expect(row.getByText('CG-001')).toBeVisible()
  })

  test('启用页第二页局部更新保留滚动位置，保存失败阻止翻页', async ({ page }) => {
    // 紧凑行高下 900px 视口可一屏展示 20 行，收窄视口高度以确保列表产生真实滚动。
    await page.setViewportSize({ width: page.viewportSize().width, height: 600 })
    const calls = await mockTemplates(page, 45)
    await page.goto(path)
    await page.getByRole('tab', { name: '启用', exact: true }).click()
    await expect.poll(() => calls.searches.at(-1).isActived).toBe(true)
    await page.locator('.ant-pagination-next').click()
    const row = rowAt(page, 16)
    await expect(row.getByText('CG-37', { exact: true })).toBeVisible()
    await row.scrollIntoViewIfNeeded()
    const scroll = () =>
      page.locator('main .ant-table-wrapper').evaluate((el) => el.parentElement.scrollTop)
    const top = await scroll()
    expect(top).toBeGreaterThan(0)
    const count = calls.searches.length
    await button(row, '编辑模板名称').click()
    const name = field(row, '模板名称')
    await name.fill('已修改第 37 行')
    await name.press('Enter')
    await expect.poll(() => calls.writes.length).toBe(1)
    await expect(name).toBeEnabled()
    expect(await scroll()).toBe(top)
    expect(calls.searches).toHaveLength(count)
    calls.fail = true
    await name.fill('保留第 37 行')
    await page.locator('.ant-pagination-next').click()
    await expect(row.getByRole('alert')).toContainText('模拟保存失败')
    await expect(name).toHaveValue('保留第 37 行')
    expect(calls.searches).toHaveLength(count)
    await button(row, '放弃').click()
    calls.fail = false
    await row.getByRole('switch', { name: '启用' }).click()
    await expect(row.getByText('CG-38', { exact: true })).toBeVisible()
    expect(calls.searches.at(-1)).toMatchObject({ isActived: true, page: 2, size: 20 })
    expect(await scroll()).toBe(top)
  })

  test('服务端拒绝时保留草稿，阻止跳转，重试后允许进入详情', async ({ page }, testInfo) => {
    const calls = await mockTemplates(page)
    await page.goto(path)
    const row = rowAt(page)
    await button(row, '编辑模板名称').click()
    const name = field(row, '模板名称')
    await name.fill('重试成功的模板')
    calls.fail = true
    await button(row, '编辑').click()
    await expect(row.getByRole('alert')).toContainText('模拟保存失败')
    await expect(name).toHaveValue('重试成功的模板')
    await expect(page).toHaveURL(path)
    await page.getByRole('menuitem', { name: '首页' }).click()
    await expect(name).toHaveValue('重试成功的模板')
    await expect(page).toHaveURL(path)
    await button(rowAt(page, 1), '编辑模板名称').click()
    await expect(name).toHaveValue('重试成功的模板')
    expect(calls.writes).toHaveLength(1)
    await capture(page, testInfo.project.name + '-error')
    calls.fail = false
    await row.getByRole('button', { name: /重\s*试/ }).click()
    await expect(name).toBeFocused()
    expect(calls.writes).toHaveLength(2)
    expect(calls.writes[1].body).toEqual(calls.writes[0].body)
    await button(row, '编辑').click()
    await expect(page.getByRole('heading', { name: '重试成功的模板' })).toBeVisible()
  })

  test('站内后退和菜单跳转等待保存，失败留在原处', async ({ page }) => {
    const calls = await mockTemplates(page)
    await page.goto(path)
    await button(rowAt(page), '编辑').click()
    const row = rowAt(page)
    await button(row, '编辑单价').click()
    const price = field(row, '单价')
    await price.fill('21.88')
    calls.fail = true
    await page.goBack()
    await expect(row.getByRole('alert')).toContainText('模拟保存失败')
    await expect(price).toHaveValue('21.88')
    await expect(page).toHaveURL(path + '/1')
    calls.fail = false
    await price.fill('21.99')
    const back = Promise.withResolvers()
    calls.wait = back.promise
    await page.goBack()
    await expect(row.getByRole('status')).toBeVisible()
    await expect(page).toHaveURL(path + '/1')
    back.resolve()
    await expect(page).toHaveURL(path)
    await button(row, '编辑模板名称').click()
    await field(row, '模板名称').fill('回到首页')
    const home = Promise.withResolvers()
    calls.wait = home.promise
    await page.getByRole('menuitem', { name: '首页' }).click()
    await expect(row.getByRole('status')).toBeVisible()
    await expect(page).toHaveURL(path)
    home.resolve()
    await expect(page).toHaveURL('/home')
    expect(calls.writes.map((w) => w.body.price ?? w.body.bjName)).toEqual([
      21.88,
      21.99,
      '回到首页'
    ])
  })

  test('数字与备注校验，Esc、换行和刷新保护', async ({ page }) => {
    const calls = await mockTemplates(page)
    await page.goto(path + '/1')
    const row = rowAt(page)
    await button(row, '编辑税率').click()
    const qty = field(row, '税率')
    await qty.fill('xx')
    await qty.press('Enter')
    await expect(row.getByRole('alert')).toContainText('数字')
    await qty.press('Escape')
    await button(row, '编辑单价').click()
    await field(row, '单价').fill('12.3456')
    await field(row, '单价').blur()
    await expect(row.getByRole('alert')).toContainText('三位小数')
    await button(row, '放弃').click()
    expect(calls.writes).toHaveLength(0)
    await button(row, '编辑税率').click()
    const quantity = field(row, '税率')
    await quantity.fill('27')
    const dialog = page.waitForEvent('dialog')
    const reload = page.reload({ timeout: 3000 }).catch(() => null)
    const leave = await dialog
    expect(leave.type()).toBe('beforeunload')
    await leave.dismiss()
    await reload
    await expect(quantity).toHaveValue('27')
    await quantity.press('Escape')
    await button(row, '编辑明细').click()
    const drawer = page.getByRole('dialog', { name: '编辑报价明细' })
    const remark = drawer.getByLabel('备注')
    await expect(remark).toHaveValue('按实际计费')
    await remark.fill('首行\n次行')
    await drawer.getByRole('button', { name: /^保\s*存$/ }).click()
    await expect(drawer).toBeHidden()
    await expect.poll(() => calls.writes.at(-1)?.body.remark).toBe('首行\n次行')
    await button(row, '编辑明细').click()
    await expect(remark).toHaveValue('首行\n次行')
    await remark.fill('')
    await drawer.getByRole('button', { name: /^保\s*存$/ }).click()
    await expect.poll(() => calls.writes.length).toBe(2)
    expect(calls.writes.at(-1).body.remark).toBeUndefined()
  })
  test('跨过 767 和 768 像素保留失败草稿，处理后恢复手机原流程', async ({ page }, testInfo) => {
    const calls = await mockTemplates(page)
    const desktop = { width: 768, height: 900 }
    const mobile = { width: 767, height: 900 }
    await page.setViewportSize(desktop)
    await page.goto(path)
    const row = rowAt(page)
    await button(row, '编辑模板名称').click()
    calls.fail = true
    await field(row, '模板名称').fill('保留主表输入')
    await field(row, '模板名称').press('Enter')
    await expect(row.getByRole('alert')).toBeVisible()
    await page.setViewportSize(mobile)
    const pending = page.getByRole('group', { name: '未保存的修改' })
    await expect(field(pending, '模板名称')).toHaveValue('保留主表输入')
    await page.setViewportSize(desktop)
    await expect(field(row, '模板名称')).toHaveValue('保留主表输入')
    await button(row, '放弃').click()
    await button(row, '编辑').click()
    await button(row, '编辑单价').click()
    await field(row, '单价').fill('91.9')
    await field(row, '单价').press('Enter')
    await expect(row.getByRole('alert')).toBeVisible()
    await page.setViewportSize(mobile)
    await expect(field(pending, '单价')).toHaveValue('91.9')
    await expect(page.getByRole('table')).toHaveCount(0)
    calls.fail = false
    await pending.getByRole('button', { name: /重\s*试/ }).click()
    await expect(pending).toBeHidden()
    await expect(page.getByText('91.90', { exact: true })).toBeVisible()
    await page.setViewportSize({
      width: testInfo.project.name === 'narrow' ? 320 : 390,
      height: 844
    })
    await capture(page, testInfo.project.name + '-phone')
    await button(page, '编辑明细').first().click()
    await expect(page).toHaveURL(path + '/1/items/51/edit')
    await expect(page.getByLabel('单价')).toHaveValue('91.900')
    expect(calls.writes).toHaveLength(3)
  })

  test('点击开关前等前一格保存，离开时等开关提交，不重复保存', async ({ page }) => {
    const calls = await mockTemplates(page)
    await page.goto(path + '/1')
    const row = rowAt(page)
    await button(row, '编辑币种').click()
    await row.getByRole('combobox', { name: '币种' }).fill('usd')
    const first = Promise.withResolvers()
    const second = Promise.withResolvers()
    calls.wait = first.promise
    await row.getByRole('switch', { name: '含税' }).click()
    await expect.poll(() => calls.writes.length).toBe(1)
    calls.wait = second.promise
    await button(page, '返回列表').click()
    first.resolve()
    await expect.poll(() => calls.writes.length).toBe(2)
    await expect(page).toHaveURL(path + '/1')
    expect(calls.writes[0].body).toMatchObject({ currency: 'USD', withTax: false })
    expect(calls.writes[1].body).toMatchObject({ currency: 'USD', withTax: true })
    second.resolve()
    await expect(page).toHaveURL(path)
    expect(calls.writes).toHaveLength(2)
  })
  test('可选业务子类直接清除，非空项变更与成功返回', async ({ page }) => {
    const calls = await mockTemplates(page)
    await page.goto(path)
    const row = rowAt(page)
    await button(row, '编辑业务子类').click()
    await row.locator('.ant-select-clear').click()
    await expect.poll(() => calls.writes.length).toBe(1)
    expect(calls.writes[0].body.servTypeId).toBe(null)
    await field(row, '模板名称').click()
    await field(row, '模板名称').fill('新版本')
    const waiting = Promise.withResolvers()
    calls.wait = waiting.promise
    await button(row, '编辑').click()
    await expect(row.getByRole('status')).toBeVisible()
    await expect(page).toHaveURL(path)
    waiting.resolve()
    await expect(page).toHaveURL(path + '/1')
    await expect(page.getByRole('heading', { name: '新版本' })).toBeVisible()
    await button(page, '返回列表').click()
    await expect(row.getByText('新版本')).toBeVisible()
    await expect(row.getByText('—')).toBeVisible()
    expect(calls.writes).toHaveLength(2)
  })
  test('改值立即打开编辑抽屉再保存后，行内能读取抽屉新值', async ({ page }) => {
    const calls = await mockTemplates(page)
    await page.goto(path + '/1')
    const row = rowAt(page)
    await button(row, '编辑单价').click()
    const price = field(row, '单价')
    await price.fill('121')
    await button(row, '编辑明细').click()
    const drawer = page.getByRole('dialog', { name: '编辑报价明细' })
    await expect(drawer.getByLabel('单价')).toHaveValue('121.000')
    await drawer.getByLabel('单价').fill('162.345')
    await drawer.getByRole('button', { name: /保\s*存/ }).click()
    await expect(drawer).toBeHidden()
    await expect(row.getByText('162.345')).toBeVisible()
    await button(row, '编辑单价').click()
    await expect(price).toHaveValue('162.345')
    await field(row, '税率').click()
    await field(row, '税率').fill('26')
    await field(row, '税率').press('Enter')
    await expect.poll(() => calls.writes.length).toBe(3)
    expect(calls.writes.at(-1).body).toMatchObject({ taxRate: 26, price: 162.345 })
  })
  test('明细检查失败时保护业务类型，重试后可修改，空备注不重复写入', async ({ page }) => {
    const calls = await mockTemplates(page)
    await page.route(
      '**/finscg/bj-tpl-item?*',
      (route) =>
        route.fulfill({
          json: { code: 500, message: '明细检查失败' }
        }),
      { times: 1 }
    )
    await page.goto(path)
    const row = rowAt(page, 1)
    await button(row, '编辑业务类型').click()
    const retry = page
      .locator('.ant-select-dropdown:visible')
      .getByRole('button', { name: '加载失败，重试' })
    await expect(retry).toBeVisible()
    await expect(choice(page, '陆运')).toHaveCount(0)
    await retry.click()
    await choice(page, '陆运').click()
    await choice(page, '陆运服务').click()
    await expect.poll(() => calls.writes.length).toBe(1)
    await field(row, '备注').click()
    await field(row, '备注').fill('   ')
    await field(row, '备注').blur()
    await expect(button(row, '编辑备注')).toHaveText('—')
    expect(calls.writes).toHaveLength(1)
  })

  test('从详情返回时等待筛选同步，下一次整行提交保留抽屉修改', async ({ page }) => {
    const calls = await mockTemplates(page)
    await page.goto(path)
    await page.getByRole('tab', { name: '启用', exact: true }).click()
    await expect.poll(() => calls.searches.at(-1).isActived).toBe(true)
    const row = rowAt(page)
    await button(row, '编辑').click()
    await page.getByRole('button', { name: '编辑报价信息' }).click()
    const drawer = page.getByRole('dialog', { name: '编辑采购报价模板' })
    await drawer.getByLabel('模板名称').fill('详情更新后的名称')
    const sync = Promise.withResolvers()
    calls.waitForSearch = sync.promise
    await drawer.getByRole('button', { name: /^保\s*存$/ }).click()
    await expect(drawer).toBeHidden()
    await button(page, '返回列表').click()
    const first = page.locator('tr[data-row-key="1"]')
    await expect(first.getByText('详情更新后的名称')).toBeVisible()
    await expect(first.locator('xpath=ancestor::*[@inert]')).toHaveCount(1)
    sync.resolve()
    await button(row, '编辑备注').click()
    const note = field(row, '备注')
    await note.fill('列表修改了备注')
    await note.press('Enter')
    await expect.poll(() => calls.writes.length).toBe(2)
    expect(calls.writes[1].body).toMatchObject({
      bjName: '详情更新后的名称',
      remark: '列表修改了备注'
    })
  })
})

test('缺少产品服务时新增明细先打开费用抽屉，补选后返回继续选择', async ({ page }) => {
  const calls = await mockTemplates(page)
  calls.templates[0].servNameId = null
  await page.goto(path + '/1')
  await page.getByRole('button', { name: '新增报价明细' }).click()
  const picker = page.getByRole('dialog', { name: '选择费用项目' })
  await expect(picker.getByText(/请先编辑报价信息/)).toBeVisible()
  await expect(picker.getByRole('button', { name: /^确\s*认$/ })).toBeDisabled()
  await button(picker, '编辑报价信息').click()
  const edit = page.getByRole(page.viewportSize().width >= 768 ? 'dialog' : 'region', {
    name: '编辑采购报价模板'
  })
  await edit.getByRole('combobox', { name: '产品服务' }).click()
  await choice(page, '进口清关').click()
  await edit.getByRole('button', { name: /^保\s*存$/ }).click()
  await expect(picker.getByText('报关费', { exact: true })).toBeVisible()
  await picker.getByRole('button', { name: /^取\s*消$/ }).click()
  await expect(page).toHaveURL(/bj-tpl-info\/1$/)
})
