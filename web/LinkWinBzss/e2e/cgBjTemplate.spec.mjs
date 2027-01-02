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
        routes: [],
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

  test('收支项目和单位始终只读', async ({ page }) => {
    const calls = await mockTemplates(page)
    await page.goto(path + '/1')
    const row = rowAt(page)
    await expect(row.getByText('票', { exact: true })).toBeVisible({ timeout: 15000 })
    await expect(row.getByRole('button', { name: /编辑收支项目|编辑单位/ })).toHaveCount(0)
    await button(row, '编辑税率').click()
    await expect(field(row, '税率')).toBeFocused()
    await expect(row.getByRole('combobox', { name: '收支项目' })).toHaveCount(0)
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
    await button(row, '编辑备注').click()
    const drawer = page.getByRole('dialog', { name: '编辑备注' })
    const remark = drawer.getByLabel('备注')
    await expect(remark).toHaveValue('按实际计费')
    await remark.fill('首行\n次行')
    await drawer.getByRole('button', { name: /^保\s*存$/ }).click()
    await expect(drawer).toBeHidden()
    await expect.poll(() => calls.writes.at(-1)?.body.remark).toBe('首行\n次行')
    await button(row, '编辑备注').click()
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
  test('改价立即打开备注弹窗，后续行内保存保留价格和备注', async ({ page }) => {
    const calls = await mockTemplates(page)
    await page.goto(path + '/1')
    const row = rowAt(page)
    await button(row, '编辑单价').click()
    const price = field(row, '单价')
    await price.fill('121')
    await button(row, '编辑备注').click()
    const drawer = page.getByRole('dialog', { name: '编辑备注' })
    await drawer.getByLabel('备注').fill('新备注')
    await drawer.getByRole('button', { name: /保\s*存/ }).click()
    await expect(drawer).toBeHidden()
    await expect(row.getByText('121.00')).toBeVisible()
    await button(row, '编辑单价').click()
    await expect(price).toHaveValue('121')
    await field(row, '税率').click()
    await field(row, '税率').fill('26')
    await field(row, '税率').press('Enter')
    await expect.poll(() => calls.writes.length).toBe(3)
    expect(calls.writes.at(-1).body).toMatchObject({ taxRate: 26, price: 121, remark: '新备注' })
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
  const picker = page.getByRole('dialog', { name: '选择收支项目' })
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

test('表头批量修改收费与计价方式，仅保存选中行并支持阶梯', async ({ page }) => {
  const calls = await mockTemplates(page)
  await page.goto(path + '/1')
  const all = page.getByRole('checkbox', { name: '全选报价明细' })
  await page.getByRole('checkbox', { name: '选择明细 51' }).check()
  await expect(all).toHaveJSProperty('indeterminate', true)
  const open = async (name, value) => {
    await button(page, '批量修改' + name).click()
    const dialog = page.getByRole('dialog', { name: '批量修改' + name })
    await dialog.getByRole('combobox').click()
    await choice(page, value).click()
    return dialog
  }
  const save = async (dialog) => {
    await dialog.getByRole('button', { name: /^保\s*存$/ }).click()
    await expect(dialog).toBeHidden()
  }
  const cancel = await open('收费方式', '实报')
  await cancel.getByRole('button', { name: /^取\s*消$/ }).click()
  await expect(cancel).toBeHidden()
  expect(calls.writes).toHaveLength(0)
  await save(await open('收费方式', '实报'))
  expect(calls.writes).toMatchObject([
    { target: itemApi + '/51', body: { recMethod: 1, priceMode: 1, price: 0, tiers: [] } }
  ])
  await all.check()
  const dialog = await open('计价方式', '阶梯价')
  await expect(dialog.locator('.ant-drawer-body')).toBeVisible()
  await dialog.getByRole('button', { name: '添加阶梯' }).click()
  await dialog.getByLabel('数量至').first().fill('5')
  await dialog.getByLabel('单价').first().fill('11.125')
  await save(dialog)
  expect(calls.writes).toHaveLength(3)
  for (const line of calls.lines)
    expect(line).toMatchObject({
      recMethod: 2,
      priceMode: 3,
      tiers: [{ begQty: 1, endQty: 5, price: 11.125 }]
    })
  await save(await open('计价方式', '固定价'))
  for (const line of calls.lines)
    expect(line).toMatchObject({ recMethod: 2, priceMode: 2, tiers: [] })
})

test('表头批量保存中断时仅重试未成功的行', async ({ page }) => {
  const calls = await mockTemplates(page)
  await page.goto(path + '/1')
  await page.getByRole('checkbox', { name: '全选报价明细' }).check()
  await button(page, '批量修改收费方式').click()
  const dialog = page.getByRole('dialog', { name: '批量修改收费方式' })
  await dialog.getByRole('combobox').click()
  await choice(page, '实报').click()
  const save = dialog.getByRole('button', { name: /^保\s*存$/ })
  let attempts = 0
  await page.route('**/bj-tpl-item/*', (route) => {
    if (route.request().method() === 'PUT') calls.fail = ++attempts === 2
    return route.fallback()
  })
  await save.click()
  await expect(dialog.getByText(/已保留未保存的选择/)).toBeVisible()
  await expect(dialog.getByText('已选 1 项')).toBeVisible()
  await save.click()
  await expect(dialog).toBeHidden()
  expect(calls.writes).toHaveLength(3)
  expect(calls.writes[1].target).toBe(calls.writes[2].target)
  expect(calls.writes[0].target).not.toBe(calls.writes[2].target)
})

test('行内计价直接保存，阶梯抽屉和备注弹窗不跳转', async ({ page }) => {
  const calls = await mockTemplates(page)
  await page.goto(path + '/1')
  const row = rowAt(page)
  const choose = async (name, value) => {
    await row.getByRole('combobox', { name }).click()
    await choice(page, value).click()
  }
  await choose('收费方式', '实报')
  await expect.poll(() => calls.lines[0].recMethod).toBe(1)
  expect(calls.lines[0]).toMatchObject({ price: 0, priceMode: 1, tiers: [] })
  await choose('收费方式', '计价')
  await expect.poll(() => calls.lines[0].priceMode).toBe(2)
  await choose('计价方式', '阶梯价')
  const modal = page.getByRole('dialog', { name: '编辑阶梯价' })
  await modal.getByLabel('数量至').first().fill('5')
  await modal.getByLabel('单价').first().fill('7.25')
  await modal.getByRole('button', { name: /^保\s*存$/ }).click()
  await expect(modal).toBeHidden()
  expect(calls.lines[0].tiers).toMatchObject([{ begQty: 1, endQty: 5, price: 7.25 }])
  await row.getByText('1 档').click()
  await expect(modal.getByLabel('数量至').first()).toHaveValue('5')
  await modal.getByRole('button', { name: /^取\s*消$/ }).click()
  await button(row, '编辑备注').click()
  const note = page.getByRole('dialog', { name: '编辑备注' })
  await note.getByLabel('备注').fill('备注内容')
  await note.getByRole('button', { name: /^保\s*存$/ }).click()
  await expect(note).toBeHidden()
  expect(calls.lines[0].tiers).toHaveLength(1)
  await choose('计价方式', '固定价')
  await expect.poll(() => calls.lines[0].priceMode).toBe(2)
  expect(calls.lines[0]).toMatchObject({ tiers: [], remark: '备注内容' })
  expect(calls.writes).toHaveLength(5)
  await expect(page).toHaveURL(path + '/1')
})

test('报价明细按收支项目排序，同序按关联ID，未关联的历史行保留在末尾', async ({ page }) => {
  const calls = await mockTemplates(page)
  calls.lines.push({ ...calls.lines[0], id: 53, feeItemId: 33 })
  const fee = (id, feeItemId, sortIndex) => ({
    id,
    feeItemId,
    sortIndex,
    servItemId: 51,
    servKindId: 1,
    isCommon: true,
    servTypeIds: [],
    isBuy: true,
    feeItemIsActived: true
  })
  let fees = [fee(6, 31, 4), fee(3, 32, 4), fee(9, 32, 7)]
  await page.route('**/fee-item-x-view?*', (route) =>
    route.fulfill({ json: { code: 0, data: { items: fees, total: fees.length } } })
  )
  await page.goto(path + '/1')
  const ids = () =>
    page.locator('tr[data-row-key]').evaluateAll((rows) => rows.map((row) => row.dataset.rowKey))
  await expect(rowAt(page)).toBeVisible({ timeout: 60000 })
  await expect.poll(ids).toEqual(['52', '51', '53'])
  fees = [fee(6, 31, 2), fee(3, 32, 4), fee(9, 32, 7), fee(10, 33, 0)]
  await page.reload()
  await expect(rowAt(page)).toBeVisible({ timeout: 60000 })
  await expect.poll(ids).toEqual(['53', '51', '52'])
})

test('阶梯表格行内与展开编辑共用草稿，校验连续区间并适配窄屏', async ({ page }) => {
  const calls = await mockTemplates(page)
  await page.goto(path + '/1')
  await rowAt(page).getByRole('combobox', { name: '计价方式' }).click()
  await choice(page, '阶梯价').click()
  const modal = page.getByRole('dialog', { name: '编辑阶梯价' })
  const save = modal.getByRole('button', { name: /^保\s*存$/ })
  await expect(modal.locator('.ant-drawer-body')).toBeVisible()
  await modal.getByLabel('数量至').fill('5')
  await modal.getByLabel('数量至').press('Enter')
  await expect(modal.getByLabel('单价')).toBeFocused()
  await modal.getByLabel('单价').fill('12')
  const checkActions = async () => {
    const cell = modal.locator('tbody tr:first-child td:last-child').first()
    const [edit, remove] = await cell
      .getByRole('button')
      .evaluateAll((buttons) => buttons.map((button) => button.offsetTop))
    expect(edit).toBeDefined()
    expect(remove).toBe(edit)
    expect(await cell.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBeTruthy()
  }
  await checkActions()
  await modal.getByLabel('编辑阶梯', { exact: true }).click()
  const panel = modal.locator('section')
  await panel.getByLabel('单价').fill('9')
  await panel.getByRole('button', { name: /取\s*消/ }).click()
  await expect(modal.getByLabel('单价')).toHaveValue('12.000')
  await modal.getByRole('button', { name: '添加阶梯' }).click()
  await expect(modal.getByLabel('数量从').last()).toHaveValue('6')
  await modal.getByLabel('数量从').last().fill('7')
  await modal.getByLabel('数量至').last().fill('10')
  await modal.getByLabel('单价').last().fill('8')
  await save.click()
  await expect(modal.getByText('请填写连续且不重叠的数量区间').first()).toBeVisible()
  expect(calls.writes).toHaveLength(0)
  await page.setViewportSize({ width: 375, height: 812 })
  await modal.getByLabel('编辑阶梯', { exact: true }).last().click()
  await panel.getByLabel('数量从').fill('6')
  await panel.getByLabel('备注').fill('第二档')
  await checkActions()
  expect(await modal.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBeTruthy()
  await panel.getByRole('button', { name: /确\s*定/ }).click()
  await expect(panel).toHaveCount(0)
  expect(calls.writes).toHaveLength(0)
  await save.click()
  await expect(modal).toBeHidden()
  expect(calls.writes).toHaveLength(1)
  await page.getByRole('button', { name: '2 档' }).click()
  await expect(modal.locator('.ant-drawer-body')).toBeVisible()
  await expect(modal.getByText('第二档')).toBeVisible()
  await modal.getByRole('button', { name: /^取\s*消$/ }).click()
  await expect(modal).toBeHidden()
  expect(calls.writes).toHaveLength(1)
  expect(calls.lines[0].tiers).toMatchObject([
    { begQty: 1, endQty: 5, price: 12 },
    { begQty: 6, endQty: 10, price: 8, remark: '第二档' }
  ])
})

test('路线价整线和关联站点保存，切换路线清空站点，重复组合不可保存', async ({ page }) => {
  const calls = await mockTemplates(page)
  await page.goto(path + '/1')
  const row = rowAt(page)
  await row.getByRole('combobox', { name: '计价方式' }).click()
  await choice(page, '路线价').click()
  const drawer = page.getByRole('dialog', { name: '编辑路线价' })
  async function select(label, name) {
    await drawer.getByRole('combobox', { name: label }).last().click()
    await choice(page, name).click()
  }
  await select('派送路线', '北线')
  await drawer.getByLabel('单价').fill('120')
  await drawer.getByRole('button', { name: '添加路线价' }).click()
  await select('派送路线', '北线')
  await drawer.getByLabel('单价').last().fill('95.125')
  const save = drawer.getByRole('button', { name: /^保\s*存$/ })
  await save.click()
  await expect(drawer.getByText('同一路线和站点不能重复计价')).toBeVisible()
  expect(calls.writes).toHaveLength(0)
  await select('派送站点', '北站')
  await select('派送路线', '南线')
  await expect(drawer.getByText('整条路线', { exact: true })).toHaveCount(2)
  await select('派送路线', '北线')
  await select('派送站点', '北站')
  await save.click()
  await expect(drawer).toBeHidden()
  expect(calls.lines[0]).toMatchObject({
    priceMode: 4,
    price: 0,
    tiers: [],
    routes: [
      { dlvRouteId: 11, cityStationId: 0, price: 120 },
      { dlvRouteId: 11, cityStationId: 21, price: 95.125 }
    ]
  })
  await row.getByText('2 条').click()
  await expect(drawer.getByText('北站', { exact: true })).toBeVisible()
  await drawer.getByRole('button', { name: /^取\s*消$/ }).click()
  await row.getByRole('combobox', { name: '计价方式' }).click()
  await choice(page, '固定价').click()
  await expect.poll(() => calls.lines[0].routes).toEqual([])
})

test('批量路线价写入整线价格，手机卡片展开修改单价', async ({ page }) => {
  const calls = await mockTemplates(page)
  await page.goto(path + '/1')
  await page.getByRole('checkbox', { name: '全选报价明细' }).check()
  await button(page, '批量修改计价方式').click()
  const batch = page.getByRole('dialog', { name: '批量修改计价方式' })
  await batch.getByRole('combobox').click()
  await choice(page, '路线价').click()
  await batch.getByRole('button', { name: '添加路线价' }).click()
  await batch.getByRole('combobox', { name: '派送路线' }).click()
  await choice(page, '南线').click()
  await batch.getByLabel('单价').fill('88')
  const save = /^保\s*存$/
  await batch.getByRole('button', { name: save }).click()
  await expect(batch).toBeHidden()
  expect(calls.writes).toHaveLength(2)
  for (const line of calls.lines)
    expect(line.routes).toEqual([{ dlvRouteId: 12, cityStationId: 0, price: 88 }])
  await page.setViewportSize({ width: 375, height: 812 })
  await page
    .getByRole('list', { name: '报价明细' })
    .getByRole('button', { name: '1 条' })
    .first()
    .click()
  const drawer = page.getByRole('dialog', { name: '编辑路线价' })
  await drawer.getByLabel('单价').fill('89')
  await drawer.getByRole('button', { name: /^确\s*定$/ }).click()
  await drawer.getByRole('button', { name: save }).click()
  await expect(drawer).toBeHidden()
  expect(calls.writes[2].body.routes).toEqual([{ dlvRouteId: 12, cityStationId: 0, price: 89 }])
})

test('批量删除明细仅处理已勾选行，取消不发送请求', async ({ page }) => {
  const calls = await mockTemplates(page)
  await page.goto(path + '/1')
  const del = page.getByRole('button', { name: '批量删除明细' })
  await expect(del).toBeDisabled()
  await page.getByRole('checkbox', { name: '选择明细 51' }).check()
  await del.click()
  const popup = page.locator('.ant-popconfirm:visible')
  await expect(popup).toContainText('确认删除选中的 1 条报价明细')
  await popup.getByRole('button', { name: /取\s*消/ }).click()
  await expect(popup).toBeHidden()
  expect(calls.deletes).toEqual([])
  await del.click()
  await popup.getByRole('button', { name: /删\s*除/ }).click()
  await expect(del).toBeDisabled()
  await expect(page.getByRole('checkbox', { name: '选择明细 51' })).toHaveCount(0)
  await expect(page.getByRole('checkbox', { name: '选择明细 52' })).not.toBeChecked()
  expect(calls.deletes).toEqual([itemApi + '/51'])
})
test('批量删除明细中断后仅重试未删除的行', async ({ page }) => {
  const calls = await mockTemplates(page)
  calls.failDeleteAt = 2
  await page.goto(path + '/1')
  await page.getByRole('checkbox', { name: '全选报价明细' }).check()
  const del = page.getByRole('button', { name: '批量删除明细' })
  const confirm = async () => {
    await del.click()
    await page
      .locator('.ant-popconfirm:visible')
      .getByRole('button', { name: /删\s*除/ })
      .click()
  }
  await confirm()
  await expect(page.getByText(/剩余 1 条仍已勾选/)).toBeVisible()
  await expect(page.getByRole('checkbox', { name: '全选报价明细' })).toBeChecked()
  await confirm()
  await expect(page.getByText('暂无报价明细')).toBeVisible()
  expect(calls.deletes).toHaveLength(3)
  expect(calls.deletes[0]).not.toBe(calls.deletes[1])
  expect(calls.deletes[1]).toBe(calls.deletes[2])
})

test('行内自动保存失败可重试，撤销恢复收费和计价方式', async ({ page }) => {
  const calls = await mockTemplates(page)
  await page.goto(path + '/1')
  const row = rowAt(page)
  const original = { ...calls.lines[0] }
  calls.fail = true
  await row.getByRole('combobox', { name: '收费方式' }).click()
  await choice(page, '实报').click()
  const retry = page.getByText('保存失败，点击重试')
  await expect(retry).toBeVisible()
  await expect(row.getByText('实报').first()).toBeVisible()
  calls.fail = false
  await retry.click()
  await expect(page.getByText('已自动保存')).toBeVisible()
  expect(calls.lines[0].recMethod).toBe(1)
  await page.keyboard.press('Control+z')
  await expect(page.getByText('已撤销')).toBeVisible()
  expect(calls.lines[0]).toMatchObject({
    recMethod: original.recMethod,
    priceMode: original.priceMode,
    price: original.price
  })
})

test('单价自动保存后可用按钮撤销，断网失败恢复连接后重试', async ({ page, context }) => {
  const calls = await mockTemplates(page)
  await page.goto(path + '/1')
  const row = rowAt(page)
  const original = calls.lines[0].price
  await button(row, '编辑单价').click()
  await field(row, '单价').fill('91.9')
  calls.fail = true
  await context.setOffline(true)
  await expect(page.getByText('等待网络恢复')).toBeVisible()
  await field(row, '单价').press('Enter')
  await expect(row.getByRole('alert')).toBeVisible()
  calls.fail = false
  await context.setOffline(false)
  await expect(page.getByText('已自动保存')).toBeVisible()
  expect(calls.lines[0].price).toBe(91.9)
  await button(page, '撤销').click()
  await expect(page.getByText('已撤销')).toBeVisible()
  expect(calls.lines[0].price).toBe(original)
})
