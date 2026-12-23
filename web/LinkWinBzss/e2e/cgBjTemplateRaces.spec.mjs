import { test, expect } from '@playwright/test'
import {
  path,
  infoApi,
  itemApi,
  rowAt,
  field,
  button,
  mockTemplates
} from './cgBjTemplateFixture.mjs'

async function filterByName(page) {
  const calls = await mockTemplates(page)
  await page.goto(path)
  await expect(rowAt(page, 1)).toBeVisible()
  await field(page, '模板名称').fill('模板')
  await expect.poll(() => calls.searches.at(-1)?.bjName).toBe('模板')
  await button(rowAt(page), '编辑模板名称').click()
  await field(rowAt(page), '模板名称').fill('修改第一份模板')
  return calls
}

async function confirmDelete(page, row, name) {
  await button(row, name).click()
  await page
    .locator('.ant-popconfirm:visible')
    .getByRole('button', { name: /确\s*(定|认)/ })
    .click()
}

test.describe('采购报价模板保存与切换', () => {
  test.beforeEach(async ({ page }, testInfo) => {
    if (page.viewportSize().width < 768)
      await page.setViewportSize({
        width: testInfo.project.name === 'narrow' ? 768 : 1024,
        height: 900
      })
  })

  test('跨行切格使用筛选回读后的目标记录', async ({ page }) => {
    const calls = await filterByName(page)
    calls.templates[1].bjCode = 'CG-NEW'
    const next = rowAt(page, 1)
    await button(next, '编辑备注').click()
    const note = field(next, '备注')
    await expect(note).toBeFocused()
    await note.fill('单独修改备注')
    await note.press('Enter')
    await expect.poll(() => calls.writes.length).toBe(2)
    expect(calls.writes[1].target).toBe(infoApi + '/2')
    expect(calls.writes[1].body.bjCode).toBe('CG-NEW')
  })

  test('目标行已被筛掉时不执行排队的开关修改', async ({ page }) => {
    const calls = await filterByName(page)
    calls.templates[1].bjName = '不再匹配'
    await rowAt(page, 1).getByRole('switch', { name: '启用' }).click()
    await expect(rowAt(page, 1)).toHaveCount(0)
    await expect(rowAt(page).getByText('修改第一份模板')).toBeVisible()
    expect(calls.writes.map((w) => w.target)).toEqual([infoApi + '/1'])
  })

  test('保存后翻页不应重开旧页的输入框或沿用其快照', async ({ page }) => {
    const calls = await mockTemplates(page, 24)
    await page.goto(path)
    const row = rowAt(page)
    await button(row, '编辑模板名称').click()
    const slow = Promise.withResolvers()
    calls.wait = slow.promise
    await field(row, '模板名称').fill('第一次保存')
    await field(row, '模板名称').press('Enter')
    await expect(row.getByRole('status')).toBeVisible()
    await page.locator('.ant-pagination-next').click()
    slow.resolve()
    await expect(row.getByText('CG-21')).toBeVisible()
    calls.templates[0].bjName = '第二次更新'
    await page.locator('.ant-pagination-prev').click()
    await expect(row.getByText('第二次更新')).toBeVisible()
    await expect(field(row, '模板名称')).toHaveCount(0)
  })

  test('删除明细成功后局部移除，不产生覆盖新修改的整表回读', async ({ page }) => {
    const calls = await mockTemplates(page)
    await page.goto(path + '/1')
    await confirmDelete(page, rowAt(page, 1), '删除明细')
    await expect(rowAt(page, 1)).toHaveCount(0)
    expect(calls.deletes).toEqual([itemApi + '/52'])
    expect(calls.reads).toHaveLength(1)
  })

  test('使用原值作为输入前缀时，缩到手机仍能完成编辑', async ({ page }) => {
    const calls = await mockTemplates(page)
    await page.goto(path + '/1')
    const row = rowAt(page)
    await button(row, '编辑币种').click()
    await field(row, '币种').fill('2')
    await page.setViewportSize({ width: 390, height: 844 })
    const narrow = page.getByRole('group', { name: '未保存的修改' })
    const currency = field(narrow, '币种')
    await expect(currency).toBeFocused()
    await currency.selectText()
    await page.keyboard.type('12')
    await expect(currency).toHaveValue('12')
    await currency.press('Enter')
    await expect.poll(() => calls.writes.at(-1)?.body.currency).toBe(12)
  })

  test('超出可精确表示范围的单价不能被改值后自动提交', async ({ page }) => {
    const calls = await mockTemplates(page)
    await page.goto(path + '/1')
    const row = rowAt(page)
    await button(row, '编辑单价').click()
    const price = field(row, '单价')
    await price.fill('123456789012345.123')
    await price.press('Enter')
    await expect(row.getByRole('alert')).toContainText('精度')
    expect(calls.writes).toHaveLength(0)
    await expect(price).toHaveValue('123456789012345.123')
  })

  test('用户主动退出登录时，保存失败应保留会话和草稿', async ({ page }) => {
    const calls = await mockTemplates(page)
    await page.goto(path + '/1')
    const row = rowAt(page)
    await button(row, '编辑数量至').click()
    calls.fail = true
    await field(row, '数量至').fill('33')
    await button(page, '账号菜单').click()
    await expect(row.getByRole('alert')).toContainText('模拟保存失败')
    await page.getByRole('menuitem', { name: /退出登录/ }).click()
    await expect(page.getByRole('menuitem', { name: /退出登录/ })).toBeHidden()
    expect(calls.logouts).toBe(0)
    await expect(field(row, '数量至')).toHaveValue('33')
    await expect(page).toHaveURL(path + '/1')
  })
})

test.describe('采购报价模板异常处理', () => {
  test.beforeEach(async ({ page }) => {
    if (page.viewportSize().width < 768) await page.setViewportSize({ width: 900, height: 820 })
  })

  test('目标开关的值在回读时已改变，不能再反向提交', async ({ page }) => {
    const calls = await filterByName(page)
    calls.templates[1].isActived = false
    const target = rowAt(page, 1).getByRole('switch', { name: '启用' })
    await target.click()
    await expect(target).toHaveAttribute('aria-checked', 'false')
    await expect(rowAt(page).getByText('修改第一份模板')).toBeVisible()
    expect(calls.writes).toHaveLength(1)
  })

  test('修改已保存但同步失败时不重复写入，不接续旧开关操作', async ({ page }) => {
    const calls = await filterByName(page)
    await page.route(
      '**/finscg/bj-tpl-infos/search',
      (r) => r.fulfill({ json: { code: 500, message: '读取失败' } }),
      { times: 1 }
    )
    await rowAt(page, 1).getByRole('switch', { name: '启用' }).click()
    await expect(page.getByText('修改已保存，列表同步失败，请重新查询')).toBeVisible()
    await expect(rowAt(page).getByText('修改第一份模板')).toBeVisible()
    expect(calls.writes).toHaveLength(1)
    await button(rowAt(page), '查看明细').click()
    await expect(page).toHaveURL(path + '/1')
    expect(calls.writes).toHaveLength(1)
  })

  test('正在删除的明细不能再进入编辑状态，删除失败后恢复', async ({ page }) => {
    const calls = await mockTemplates(page)
    const wait = Promise.withResolvers()
    calls.waitForDelete = wait.promise
    calls.fail = true
    await page.goto(path + '/1')
    const row = rowAt(page)
    await confirmDelete(page, row, '删除明细')
    await expect.poll(() => calls.deletes.length).toBe(1)
    await expect(button(row, '编辑单价')).toBeDisabled()
    await expect(button(row, '编辑明细')).toBeDisabled()
    wait.resolve()
    await expect(page.getByText('模拟删除失败')).toBeVisible()
    await page.getByText('知道了').click()
    await button(row, '编辑单价').click()
    await expect(field(row, '单价')).toHaveValue('125.25')
    expect(calls.writes).toHaveLength(0)
  })

  test('主表和明细缺少整行必需的值时不能静默写成零值', async ({ page }) => {
    const calls = await mockTemplates(page)
    delete calls.templates[0].isActived
    delete calls.lines[0].currency
    await page.goto(path)
    const row = rowAt(page)
    await button(row, '编辑模板名称').click()
    await field(row, '模板名称').fill('不能丢失启用状态')
    await field(row, '模板名称').press('Enter')
    await expect(row.getByRole('alert')).toContainText('数据不完整')
    expect(calls.writes).toHaveLength(0)
    await button(row, '放弃').click()
    await button(row, '查看明细').click()
    await button(row, '编辑单价').click()
    await field(row, '单价').fill('30')
    await field(row, '单价').press('Enter')
    await expect(row.getByRole('alert')).toContainText('数据不完整')
    await expect(field(row, '单价')).toHaveValue('30')
    expect(calls.writes).toHaveLength(0)
  })

  test('业务类型锁定结果晚于 Tab 到达时继续聚焦业务子类', async ({ page }) => {
    await mockTemplates(page)
    const wait = Promise.withResolvers()
    await page.route('**/finscg/bj-tpl-items?*', async (r) => {
      await wait.promise
      return r.fallback()
    })
    await page.goto(path)
    const row = rowAt(page)
    await button(row, '编辑模板名称').click()
    await field(row, '模板名称').fill('新名称')
    await field(row, '模板名称').press('Tab')
    await expect(field(row, '模板名称')).toBeEnabled()
    wait.resolve()
    await expect(row.getByRole('combobox', { name: '业务类型', exact: true })).toBeDisabled()
    await expect(row.getByRole('combobox', { name: '业务子类', exact: true })).toBeFocused()
  })

  test('登录过期时跳转登录页，不能被未保存保护困在原页', async ({ page }) => {
    await mockTemplates(page)
    await page.route('**/finscg/bj-tpl-items/51', (r) =>
      r.fulfill({ status: 401, json: { code: 401, message: '会话结束' } })
    )
    await page.goto(path + '/1')
    const row = rowAt(page)
    await button(row, '编辑单价').click()
    await field(row, '单价').fill('30')
    await field(row, '单价').press('Enter')
    await expect(page).toHaveURL('/login')
  })

  test('主动退出等待保存，成功后只退出一次', async ({ page }) => {
    const calls = await mockTemplates(page)
    await page.goto(path)
    const slow = Promise.withResolvers()
    calls.wait = slow.promise
    const row = rowAt(page)
    await button(row, '编辑模板名称').click()
    await field(row, '模板名称').fill('离开前保存')
    await button(page, '账号菜单').click()
    await page.getByRole('menuitem', { name: /退出登录/ }).click()
    await expect(row.getByRole('status')).toBeVisible()
    expect(calls.logouts).toBe(0)
    slow.resolve()
    await expect.poll(() => calls.logouts).toBe(1)
    await expect(page).toHaveURL('/login')
    expect(calls.writes).toHaveLength(1)
    expect(calls.templates[0].bjName).toBe('离开前保存')
  })
})

test.describe('采购报价模板行内编辑的外部交互', () => {
  test.beforeEach(async ({ page }, testInfo) => {
    if (page.viewportSize().width < 768)
      await page.setViewportSize({
        width: testInfo.project.name === 'mobile' ? 1024 : 768,
        height: 900
      })
  })

  test('尚未触发的自动查询不会打断刚开始的输入或提前提交', async ({ page }) => {
    const calls = await mockTemplates(page)
    await page.clock.install({ time: new Date('2026-01-01T00:00:00') })
    await page.goto(path)
    const row = rowAt(page)
    await expect(button(row, '编辑模板名称')).toBeVisible()
    await page.clock.pauseAt(new Date('2026-01-01T00:01:00'))
    await field(page, '模板名称').fill('模板')
    await button(row, '编辑模板名称').click()
    const name = field(row, '模板名称')
    await name.fill('输入到一半')
    await page.clock.runFor(500)
    await page.clock.resume()
    await expect(name).toBeFocused()
    expect(calls.writes).toHaveLength(0)
    expect(calls.searches).toHaveLength(1)
    await name.press('Escape')
    await page.locator('[data-action="query"]').click()
    await expect.poll(() => calls.searches.at(-1)?.bjName).toBe('模板')
    expect(calls.writes).toHaveLength(0)
  })

  test('产品服务加载失败能直接重试，不丢已保存的单价', async ({ page }) => {
    const calls = await mockTemplates(page)
    let attempts = 0
    await page.route('**/base/serv3-name?*', (r) => {
      attempts++
      if (attempts === 1) return r.fulfill({ json: { code: 500, message: '产品信息读取失败' } })
      return r.fallback()
    })
    await page.goto(path + '/1')
    const row = rowAt(page)
    await expect(page.getByText('产品信息读取失败')).toBeVisible()
    await page.getByText('知道了').click()
    await button(row, '编辑单价').click()
    await field(row, '单价').fill('68.8')
    await field(row, '单价').press('Enter')
    await expect.poll(() => calls.writes.length).toBe(1)
    await row.getByRole('combobox', { name: '产品服务' }).click()
    await button(page, '加载失败，重试').click()
    await page.locator('.ant-select-dropdown:visible').getByText('海运派送').click()
    await expect.poll(() => calls.writes.length).toBe(2)
    expect(calls.writes[1].body).toMatchObject({ price: 68.8, servNameId: 22 })
    expect(calls.reads).toHaveLength(1)
  })

  test('采购报价单使用自己的编辑字段，销售菜单不继承采购行内编辑或退出拦截', async ({ page }) => {
    const calls = await mockTemplates(page)
    calls.menus = [
      ['销售报价模板', '/bj-templates'],
      ['采购报价单', '/cg-bj-quotes'],
      ['销售报价单', '/bj-quotes']
    ].map(([menuName, menuUrl], index) => ({ id: 3 + index, menuName, menuUrl, children: [] }))
    await page.route('**/bzss/api/**/search', (r) => {
      if (r.request().url().includes(infoApi)) return r.fallback()
      return r.fulfill({
        json: {
          code: 0,
          data: { items: [{ ...calls.templates[0], statusi: 1, statuss: '草稿' }], total: 1 }
        }
      })
    })
    await page.goto(path)
    const row = rowAt(page)
    await button(row, '编辑模板名称').click()
    await field(row, '模板名称').fill('其他页面前的最后修改')
    for (const { menuName, menuUrl } of calls.menus) {
      await page.getByRole('menuitem', { name: menuName }).click()
      await expect(page).toHaveURL(menuUrl)
      if (menuUrl === '/cg-bj-quotes') {
        await expect(button(row, '查看明细')).toBeVisible()
        await expect(button(row, '编辑模板名称')).toHaveCount(0)
        await button(row, '编辑报价名称').click()
        await expect(field(row, '报价名称')).toBeFocused()
        await field(row, '报价名称').press('Escape')
        continue
      }
      await expect(button(row, '编辑')).toBeVisible()
      await expect(button(row, '查看明细')).toHaveCount(0)
      await expect(button(row, '编辑模板名称')).toHaveCount(0)
      await row.getByText('CG-001', { exact: true }).click()
      await expect(row.getByRole('textbox')).toHaveCount(0)
      await expect(button(row, '编辑')).toBeEnabled()
    }
    expect(calls.writes).toHaveLength(1)
    await button(page, '账号菜单').click()
    await page.getByRole('menuitem', { name: /退出登录/ }).click()
    await expect(page).toHaveURL('/login')
    expect(calls.logouts).toBe(1)
    expect(calls.writes).toHaveLength(1)
  })
})
