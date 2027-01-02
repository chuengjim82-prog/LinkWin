import { test, expect } from '@playwright/test'
import {
  button,
  choice,
  field,
  rowAt,
  mockTemplates,
  path as templatePath
} from './cgBjTemplateFixture.mjs'
import {
  mockQuotes,
  quotePath,
  details,
  combo,
  save,
  shot,
  prepareQuoteTable
} from './cgBjQuoteFixture.mjs'

test.beforeEach(prepareQuoteTable)

test('字典中包含空记录时可以原地重新加载产品，不丢报价', async ({ page }) => {
  const calls = await mockQuotes(page)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route(
    '**/base/serv3-name?*',
    (r) => r.fulfill({ json: { code: 0, data: { items: [null], total: 1 } } }),
    { times: 1 }
  )
  await page.goto(quotePath)
  const row = rowAt(page)
  await button(row, '编辑产品服务').click()
  await button(page, '加载失败，重试').click()
  await choice(page, '海运派送').click()
  await expect.poll(() => calls.writes.at(-1)?.body.servNameId).toBe(22)
  expect(errors).toHaveLength(0)
  expect(calls.reads).toHaveLength(1)
})

test('抽屉已请求后退时跨到手机宽度，保存完成后仍回到详情', async ({ page }, info) => {
  const calls = await mockQuotes(page)
  await page.goto(quotePath)
  await button(rowAt(page), '编辑').click()
  await page.getByRole('button', { name: '卡片视图' }).click()
  await button(page, '编辑明细').first().click()
  const dialog = page.getByRole('dialog', { name: '编辑报价明细' })
  await dialog.getByLabel('单价').fill('165.88')
  const wait = Promise.withResolvers()
  calls.wait = wait.promise
  await save(dialog).click()
  await expect.poll(() => calls.writes.length).toBe(1)
  await page.goBack()
  await expect(page).toHaveURL(details + '/items/51/edit')
  await page.setViewportSize({ width: info.project.name === 'narrow' ? 320 : 390, height: 844 })
  await expect(page.getByRole('region', { name: '编辑报价明细' })).toBeVisible()
  wait.resolve()
  await expect(page).toHaveURL(details)
  await expect(page.getByText('165.88', { exact: true })).toBeVisible()
  await shot(page, 'returned-' + info.project.name)
  expect(calls.writes).toHaveLength(1)
})

test('新增明细返回错误归属时核对本单明细，不给错误行操作入口', async ({ page }) => {
  const calls = await mockQuotes(page)
  let batches = 0
  await page.route('**/finscg/bj-item/batch', (r) => {
    batches++
    const [created] = r.request().postDataJSON()
    calls.lines.unshift({ ...created, id: 77 })
    return r.fulfill({ json: { code: 0, data: [{ ...created, id: 88, cgBjInfoId: 2 }] } })
  })
  await page.goto(details)
  await page.getByRole('button', { name: '新增报价明细' }).click()
  const drawer = page.getByRole('dialog', { name: '选择收支项目' })
  await expect(combo(drawer, '产品服务')).toHaveCount(0)
  await drawer.getByText('报关费', { exact: true }).click()
  await drawer.getByRole('button', { name: /^确\s*认$/ }).click()
  await expect(drawer).toBeHidden()
  await expect(rowAt(page).locator('td').first()).toHaveText('77')
  await expect(page.locator('tr[data-row-key="88"]')).toHaveCount(0)
  expect(batches).toBe(1)
  expect(calls.reads).toHaveLength(2)
})

test('回读失败时不能用旧数据继续执行待删除操作，查询后可再删除', async ({ page }) => {
  const calls = await mockQuotes(page)
  await page.goto(quotePath)
  await field(page, '报价名称').fill('海运')
  await expect.poll(() => calls.searches.at(-1)?.bjName).toBe('海运')
  const row = rowAt(page)
  const wait = Promise.withResolvers()
  await page.route(
    '**/finscg/bj-info/search',
    async (r) => {
      await wait.promise
      return r.fulfill({ json: { code: 400, message: '本次同步失败' } })
    },
    { times: 1 }
  )
  await button(row, '编辑报价名称').click()
  await field(row, '报价名称').fill('海运调价')
  const remove = async () => {
    await button(rowAt(page, 1), '删除').click()
    await page
      .locator('.ant-popconfirm:visible')
      .getByRole('button', { name: /确\s*(定|认)/ })
      .click()
  }
  await remove()
  wait.resolve()
  await expect(page.getByText('修改已保存，列表同步失败，请重新查询')).toBeVisible()
  await expect(button(rowAt(page, 1), '删除')).toBeEnabled()
  expect(calls.deletes).toHaveLength(0)
  await page.locator('[data-action=query]').click()
  await expect.poll(() => calls.searches.length).toBe(3)
  await remove()
  await expect.poll(() => calls.deletes.length).toBe(1)
  expect(calls.writes).toHaveLength(1)
})

test('完整编辑跨屏后保存失败，保留输入重试，不回填旧单价', async ({ page }, info) => {
  const calls = await mockQuotes(page)
  await page.goto(details)
  await page.getByRole('button', { name: '卡片视图' }).click()
  await button(page, '编辑明细').first().click()
  const drawer = page.getByRole('dialog', { name: '编辑报价明细' })
  await drawer.getByLabel('单价').fill('199.375')
  await expect(drawer.getByLabel('单位')).toBeDisabled()
  const wait = Promise.withResolvers()
  calls.wait = wait.promise
  calls.fail = true
  await save(drawer).click()
  await expect.poll(() => calls.writes.length).toBe(1)
  await page.setViewportSize({ width: info.project.name === 'narrow' ? 320 : 390, height: 844 })
  const phone = page.getByRole('region', { name: '编辑报价明细' })
  await expect(phone).toBeVisible()
  wait.resolve()
  await page.getByText('知道了').click()
  await expect(phone.getByLabel('单价')).toHaveValue('199.375')
  await expect(phone.getByLabel('单位')).toHaveValue('票')
  await shot(page, 'retry-form-' + info.project.name)
  calls.fail = false
  await save(phone).click()
  await expect(page).toHaveURL(details)
  expect(calls.writes[1]).toEqual(calls.writes[0])
})

test('批量新增已提交但回读失败，重新加载只读本单且不重复新增', async ({ page }) => {
  const calls = await mockQuotes(page)
  let batches = 0
  await page.goto(details)
  await page.getByRole('button', { name: '新增报价明细' }).click()
  await page.route('**/finscg/bj-item/batch', (r) => {
    batches++
    const [created] = r.request().postDataJSON()
    calls.lines.unshift({ ...created, id: 63 })
    return r.fulfill({ json: { code: 0, data: [] } })
  })
  await page.route(
    '**/finscg/bj-item?*',
    (r) => r.fulfill({ json: { code: 500, message: '明细暂时不可用' } }),
    { times: 1 }
  )
  const drawer = page.getByRole('dialog', { name: '选择收支项目' })
  await expect(combo(drawer, '产品服务')).toHaveCount(0)
  await drawer.getByText('报关费', { exact: true }).click()
  await drawer.getByRole('button', { name: /^确\s*认$/ }).click()
  await expect(page.getByText(/明细已提交/)).toBeVisible()
  await expect(page).toHaveURL(details)
  await expect(button(page, '提交审核')).toBeDisabled()
  await button(page, '重新加载').click()
  await expect(rowAt(page).locator('td').first()).toHaveText('63')
  expect(batches).toBe(1)
})

test('明细抽屉的费用资料延迟失败时保留输入并原地重试', async ({ page }, info) => {
  await mockQuotes(page)
  const waiting = Promise.withResolvers()
  await page.route(
    '**/finis/fee-item?*',
    async (r) => {
      await waiting.promise
      return r.fulfill({ json: { code: 400, message: '模拟服务不可用' } })
    },
    { times: 1 }
  )
  await page.goto(details)
  await page.getByRole('button', { name: '卡片视图' }).click()
  await button(page, '编辑明细').first().click()
  const dialog = page.getByRole('dialog', { name: '编辑报价明细' })
  const value = dialog.getByLabel('备注')
  await value.fill('改后的备注')
  waiting.resolve()
  await expect(dialog.getByText(/基础资料加载失败/)).toBeVisible()
  await expect(value).toHaveValue('改后的备注')
  await shot(page, 'options-retry-' + info.project.name)
  await button(dialog, '重新加载').click()
  await expect(dialog.getByText(/基础资料加载失败/)).toHaveCount(0)
  await expect(value).toHaveValue('改后的备注')
})
test('直接点击有明细的业务类型，按 Tab 应进入本行业务子类', async ({ page }) => {
  await mockQuotes(page)
  await page.goto(quotePath)
  const row = rowAt(page)
  await button(row, '编辑业务类型').click()
  await expect(row.getByRole('combobox', { name: '业务类型' })).toBeDisabled()
  await page.keyboard.press('Tab')
  await expect(row.getByRole('combobox', { name: '业务子类' })).toBeFocused()
})
test('第二格保存失败后按 Esc 只撤销本次修改', async ({ page }) => {
  const calls = await mockQuotes(page)
  await page.goto(details)
  const row = rowAt(page)
  await button(row, '编辑单价').click()
  await field(row, '单价').fill('91.125')
  await field(row, '单价').press('Tab')
  await expect(row.getByRole('combobox', { name: '币种' })).toBeFocused()
  calls.fail = true
  await row.getByRole('combobox', { name: '币种' }).fill('usd')
  await row.getByRole('combobox', { name: '币种' }).press('Enter')
  await expect(row.getByRole('alert')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(button(row, '编辑币种')).toHaveText('CNY')
  await expect(button(row, '编辑单价')).toHaveText('91.125')
  expect(calls.writes.length).toBe(2)
})
test('报价主表未保存的修改阻止退出且可重试', async ({ page }) => {
  const calls = await mockQuotes(page)
  await page.goto(quotePath)
  const row = rowAt(page)
  await button(row, '编辑报价名称').click()
  const name = field(row, '报价名称')
  await name.fill('退出前修改')
  const wait = Promise.withResolvers()
  calls.wait = wait.promise
  calls.fail = true
  await button(page, '账号菜单').click()
  await page.getByRole('menuitem', { name: /退出登录/ }).click()
  await expect(row.getByRole('status')).toBeVisible()
  wait.resolve()
  await expect(row.getByRole('alert')).toBeVisible()
  await expect(name).toHaveValue('退出前修改')
  expect(calls.logouts).toBe(0)
  calls.fail = false
  await row.getByRole('button', { name: /重\s*试/ }).click()
  await expect(name).toBeFocused()
  await button(page, '账号菜单').click()
  await page.getByRole('menuitem', { name: /退出登录/ }).click()
  await expect(page).toHaveURL('/login')
  expect(calls.logouts).toBe(1)
  expect(calls.writes).toHaveLength(2)
})
test('报价行内保存遇到会话过期会跳转登录页', async ({ page }) => {
  await mockQuotes(page)
  await page.route('**/finscg/bj-info/1', (r) =>
    r.fulfill({ status: 401, json: { code: 401, message: '过期' } })
  )
  await page.goto(quotePath)
  const row = rowAt(page)
  await button(row, '编辑报价名称').click()
  await field(row, '报价名称').fill('无会话')
  await field(row, '报价名称').press('Enter')
  await expect(page).toHaveURL('/login')
})

for (const [label, path, setup, code] of [
  ['采购报价单', quotePath, mockQuotes, '报价单号'],
  ['采购报价模板', templatePath, mockTemplates, '模板单号']
]) {
  test(label + '从明细编辑链接首次返回列表会完成加载', async ({ page }, info) => {
    const calls = await setup(page)
    await page.goto(path + '/1/items/51/edit')
    const drawer = page.getByRole('dialog', { name: '编辑报价明细' })
    await drawer.getByLabel('单价').fill('199.375')
    await save(drawer).click()
    await expect(page).toHaveURL(path + '/1')
    await expect(button(rowAt(page), '编辑单价')).toHaveText('199.375')
    expect(calls.searches).toHaveLength(0)
    await button(page, '返回列表').click()
    await expect(page).toHaveURL(path)
    await expect(button(rowAt(page), '编辑' + code)).toBeVisible()
    await expect(page.getByRole('status')).toHaveCount(0)
    expect(calls.searches).toHaveLength(1)
    await button(rowAt(page), '编辑' + code).click()
    await expect(field(rowAt(page), code)).toBeFocused()
    if (path === quotePath) await shot(page, 'direct-list-' + info.project.name)
  })
}

test('悬停删除后打开确认框，提示不会挡住确认按钮', async ({ page }, info) => {
  const calls = await mockQuotes(page)
  await page.clock.install({ time: new Date('2026-01-01T00:00:00') })
  await page.goto(quotePath)
  const remove = button(rowAt(page, 1), '删除')
  await expect(remove).toBeEnabled()
  await page.clock.pauseAt(new Date('2026-01-01T00:01:00'))
  await remove.hover()
  await page.clock.runFor(500)
  await remove.click()
  await page.clock.runFor(500)
  await page.clock.resume()
  const confirm = page
    .locator('.ant-popconfirm:visible')
    .getByRole('button', { name: /确\s*(定|认)/ })
  await expect(confirm).toBeVisible()
  await expect(page.getByRole('tooltip', { name: '删除', exact: true })).toHaveCount(0)
  await shot(page, 'confirm-' + info.project.name)
  await confirm.click()
  await expect.poll(() => calls.deletes).toEqual(['/bzss/api/finscg/bj-info/2'])
})

test('连接中断保留单价并给出重试提示，原样重试一次', async ({ page }, info) => {
  const calls = await mockQuotes(page)
  const attempts = []
  await page.route('**/finscg/bj-item/51', (route) => {
    attempts.push(route.request().postDataJSON())
    return attempts.length === 1 ? route.abort('connectionfailed') : route.fallback()
  })
  await page.goto(details)
  const row = rowAt(page)
  await button(row, '编辑单价').click()
  const price = field(row, '单价')
  await price.fill('157.125')
  await price.press('Tab')
  await expect(row.getByRole('alert')).toContainText('保存失败，请重试')
  await expect(price).toHaveValue('157.125')
  await button(page, '返回列表').click()
  await expect(page).toHaveURL(details)
  await shot(page, 'connection-' + info.project.name)
  await row.getByRole('button', { name: /重\s*试/ }).click()
  await expect(price).toBeFocused()
  await expect(row.getByRole('alert')).toHaveCount(0)
  await price.press('Escape')
  await expect(button(row, '编辑单价')).toHaveText('157.125')
  expect(attempts).toHaveLength(2)
  expect(attempts[1]).toEqual(attempts[0])
  expect(calls.writes).toHaveLength(1)
})
