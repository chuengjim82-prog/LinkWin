import { test, expect } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.route('**/base/api/auth/**', (route) =>
    route.fulfill({
      json: {
        code: 0,
        data: route.request().url().includes('menus')
          ? []
          : { userName: 'test', nickName: '测试', token: 'mock', expiresIn: 3600 }
      }
    })
  )
  await page.route('**/bzss/api/base/serv*-*', (route) =>
    route.fulfill({ json: { code: 0, data: { items: [], total: 0 } } })
  )
})

test('订单状态手机分页总数与翻页按钮保持一行', async ({ page }) => {
  const width = Math.min(page.viewportSize().width, 584)
  await page.setViewportSize({ width, height: 800 })
  await page.route('**/bzss/api/order/def-status**', (route) => {
    const current = Number(new URL(route.request().url()).searchParams.get('page'))
    const items = Array.from({ length: current === 1 ? 20 : 5 }, (_, i) => {
      const id = (current - 1) * 20 + i + 1
      return {
        id,
        names: { zh: '状态' + id },
        statuss: 'Test.' + id,
        statusLevel: 1,
        objectType: 1
      }
    })
    return route.fulfill({ json: { code: 0, data: { items, total: 25 } } })
  })
  await page.goto('/order-statuses')
  const pager = page.locator('.ant-pagination-simple')
  await expect(pager.locator('.ant-pagination-total-text')).toContainText('25')
  await pager.locator('.ant-pagination-next button').click()
  await expect(page.getByText('Test.21', { exact: true })).toBeVisible()
  const total = await pager.locator('.ant-pagination-total-text').boundingBox()
  const prev = await pager.locator('.ant-pagination-prev').boundingBox()
  expect(Math.abs(total.y + total.height / 2 - prev.y - prev.height / 2)).toBeLessThan(2)
  expect(await pager.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  await pager.locator('.ant-pagination-prev button').click()
  await expect(page.getByText('Test.1', { exact: true })).toBeVisible()
})

test('订单状态新增、编辑和删除保留当前查询', async ({ page }, testInfo) => {
  let rows = []
  let rejectSave = true
  const queries = []
  const levels = []
  await page.route('**/bzss/api/order/def-status**', (route) => {
    const req = route.request()
    if (req.method() === 'GET') {
      const params = new URL(req.url()).searchParams
      // 编辑器加载上级和下一状态的完整选项，列表独立保留筛选条件。
      if (params.get('size') !== '200') {
        levels.push(params.get('statusLevel'))
        queries.push(params.get('keyword'))
      }
      return route.fulfill({ json: { code: 0, data: { total: rows.length, items: rows } } })
    }
    if (rejectSave && req.method() === 'POST') {
      rejectSave = false
      return route.fulfill({ json: { code: 400, message: '状态码已存在，请更换状态码' } })
    }
    rows = req.method() === 'DELETE' ? [] : [{ ...req.postDataJSON(), id: 11 }]
    return route.fulfill({ json: { code: 0, data: 11 } })
  })
  await page.goto('/order-statuses')
  const search = page.getByRole('textbox', { name: '订单状态关键字' })
  await search.fill('Test')
  const level = page.getByRole('combobox', { name: '状态层级' })
  await level.click()
  await page.getByText('二级（业务状态）', { exact: true }).click()
  await expect.poll(() => levels.at(-1)).toBe('2')
  await expect.poll(() => queries.at(-1)).toBe('Test')
  await level.click()
  await page.getByText('一级（管理状态）', { exact: true }).click()
  await expect.poll(() => levels.at(-1)).toBe('1')
  const bar = page.locator('form').filter({ has: search })
  for (const width of new Set([584, page.viewportSize().width])) {
    await page.setViewportSize({ width, height: page.viewportSize().height })
    await expect
      .poll(() =>
        bar.evaluate((form) => {
          const controls = form.querySelectorAll(
            '.ant-select, .ant-input-affix-wrapper, button[data-action]'
          )
          const centers = Array.from(controls, (el) => {
            const rect = el.getBoundingClientRect()
            return rect.top + rect.height / 2
          })
          return (
            controls.length === 4 &&
            Math.max(...centers) - Math.min(...centers) < 2 &&
            form.scrollWidth <= form.clientWidth
          )
        })
      )
      .toBe(true)
  }
  await search.press('Enter')
  await expect.poll(() => queries.at(-1)).toBe('Test')
  await page.getByRole('button', { name: '新增订单状态' }).click()
  const form = page.locator('#status-editor')
  await form.getByLabel('状态值').fill('256')
  await form.getByLabel('状态码').fill('Test.Duplicate')
  await form.getByLabel(/状态名.*中文/).fill('测试草稿')
  const save = page.getByRole('button', { name: /^保\s*存$/ })
  await save.click()
  await expect(page.getByText('状态码已存在，请更换状态码')).toBeVisible()
  await expect(form.getByLabel(/状态名.*中文/)).toHaveValue('测试草稿')
  const code =
    testInfo.project.name === 'narrow'
      ? 'Test.PendingConfirmationForCustomsInspection'
      : 'Test.Draft'
  await form.getByLabel('状态码').fill(code)
  await save.click()
  await expect(page.getByText('测试草稿', { exact: true })).toBeVisible()
  if (testInfo.project.name !== 'desktop') {
    const card = page.locator('article[data-resource="order-statuses"]')
    await expect(card.getByText(code)).toBeVisible()
    await expect(card.getByText('状态值 256')).toBeVisible()
    await expect(card.getByText(/全部业务 · 全部子类/)).toBeVisible()
    await expect(card.locator('footer button')).toHaveCount(2)
    expect(await card.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  }
  if (testInfo.project.name === 'desktop') {
    const reads = queries.length
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.setViewportSize({ width: 767, height: 840 })
    await expect(page.locator('article[data-resource="order-statuses"]')).toBeVisible()
    await page.setViewportSize({ width: 768, height: 840 })
    await expect(page.getByRole('cell', { name: 'Test.Draft' })).toBeVisible()
    expect(queries).toHaveLength(reads)
  }
  expect(rows[0]).toMatchObject({
    statusi: 256,
    parentId: 0,
    nxStatusiY: 0,
    nxStatusiN: 0,
    canCancel: false,
    servKindId: 0,
    servTypeId: 0,
    isFinished: false
  })
  await page.getByRole('button', { name: '编辑' }).click()
  await form.getByLabel(/状态名.*中文/).fill('测试修改')
  await save.click()
  await expect(page.getByText('测试修改', { exact: true })).toBeVisible()
  await expect(search).toHaveValue('Test')
  await page.getByRole('button', { name: '删除' }).click()
  await page.locator('.ant-popconfirm .ant-btn-primary').click()
  await expect(page.getByText('测试修改', { exact: true })).toHaveCount(0)
  expect(queries.at(-1)).toBe('Test')
  expect(rows).toHaveLength(0)
  expect(levels.at(-1)).toBe('1')
  await level.click()
  await page.getByText('全部状态层级', { exact: true }).click()
  await expect.poll(() => levels.at(-1)).toBeNull()
  expect(queries.at(-1)).toBe('Test')
})
