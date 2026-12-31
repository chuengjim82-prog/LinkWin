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

test('业务状态定义手机分页总数与翻页按钮保持一行', async ({ page }) => {
  const width = Math.min(page.viewportSize().width, 584)
  await page.setViewportSize({ width, height: 800 })
  await page.route('**/bzss/api/base/serv6-status**', (route) => {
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
  await page.goto('/base/serv6-status')
  const pager = page.locator('.ant-pagination-simple')
  await expect(pager.locator('.ant-pagination-total-text')).toContainText('25', { timeout: 20000 })
  await pager.locator('.ant-pagination-next button').click()
  await expect(page.getByText('Test.21', { exact: true })).toBeVisible()
  const total = await pager.locator('.ant-pagination-total-text').boundingBox()
  const prev = await pager.locator('.ant-pagination-prev').boundingBox()
  expect(Math.abs(total.y + total.height / 2 - prev.y - prev.height / 2)).toBeLessThan(2)
  expect(await pager.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  await pager.locator('.ant-pagination-prev button').click()
  await expect(page.getByText('Test.1', { exact: true })).toBeVisible()
})

test('业务状态定义新增、编辑和删除保留当前查询', async ({ page }, testInfo) => {
  let rows = []
  let rejectSave = true
  const queries = []
  const levels = []
  await page.route('**/bzss/api/base/serv6-status**', (route) => {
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
  await page.goto('/base/serv6-status')
  const search = page.getByRole('textbox', { name: '业务状态定义关键字' })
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
  for (const width of new Set([584, 767, 768, page.viewportSize().width])) {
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
            controls.length === 5 &&
            Math.abs(centers[0] - centers[1]) < 2 &&
            Math.max(...centers) - Math.min(...centers) < 2 &&
            form.scrollWidth <= form.clientWidth
          )
        })
      )
      .toBe(true)
  }
  await search.press('Enter')
  await expect.poll(() => queries.at(-1)).toBe('Test')
  await page.getByRole('button', { name: '新增业务状态定义' }).click()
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
    const card = page.locator('article[data-resource="serv6-statuses"]')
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
    await expect(page.locator('article[data-resource="serv6-statuses"]')).toBeVisible()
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
    servItemId: 0,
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

test('业务子类与基础服务、层级和关键字组合查询，切换业务类型时重置', async ({ page }) => {
  let query, saved
  const labels = (id, displayName) => ({
    id,
    displayName,
    code: displayName,
    isActived: true,
    servKindId: 1
  })
  const row = {
    ...labels(8, '待提柜'),
    statusLevel: 2,
    objectType: 2,
    statusi: 42,
    statuss: 'PendingPick',
    names: { zh: '待提柜' },
    parentId: 4,
    servItemId: 0,
    sortIndex: 1
  }
  await page.route('**/bzss/api/base/serv*', (route) => {
    const req = route.request(),
      url = new URL(req.url())
    const path = url.pathname.split('/').at(-1)
    const data =
      {
        'serv1-kind': [labels(1, '海运'), labels(2, '空运')],
        'serv2-type': [
          { ...labels(7, 'JZX'), names: { zh: '集装箱' } },
          { ...labels(9, '空运子类'), servKindId: 2 }
        ],
        'serv4-item': [
          { ...labels(2, '派送'), code: 'HYPS' },
          { ...labels(3, '空运服务'), servKindId: 2 }
        ],
        'serv6-status':
          url.searchParams.get('size') === '200'
            ? [row, { ...labels(4, '执行中'), statusLevel: 1, statusi: 4 }]
            : [row]
      }[path] ?? []
    if (path === 'serv6-status' && url.searchParams.get('size') !== '200') {
      query = Object.fromEntries(url.searchParams)
    }
    return route.fulfill({ json: { code: 0, data: { items: data, total: data.length } } })
  })
  await page.route('**/bzss/api/base/serv6-status/8', (route) => {
    saved = route.request().postDataJSON()
    return route.fulfill({ json: { code: 0, data: null } })
  })
  await page.goto('/base/serv6-status')
  const filter = page.getByRole('tablist', { name: '基础服务' })
  const subtype = page.getByRole('combobox', { name: '业务子类' })
  const choices = page.locator('.ant-select-dropdown:visible .ant-select-item-option-content')
  await expect(page.getByText('待提柜', { exact: true })).toBeVisible({ timeout: 20000 })
  await expect(filter.getByRole('tab', { name: '全部' })).toHaveAttribute('aria-selected', 'true')
  expect(query).not.toHaveProperty('servTypeId')
  await subtype.click()
  await expect(choices).toHaveText(['全部业务子类', '通用', '集装箱'])
  await choices.filter({ hasText: '通用' }).click()
  await expect.poll(() => query.servTypeId).toBe('0')
  await filter.getByRole('tab', { name: '通用' }).click()
  await expect.poll(() => query).toMatchObject({ servTypeId: '0', servItemId: '0' })
  await page.getByRole('button', { name: '编辑' }).click()
  const form = page.locator('#status-editor')
  await form.getByRole('combobox', { name: '基础服务' }).click()
  await expect(choices).toHaveText(['通用', '派送'])
  await choices.filter({ hasText: '派送' }).click()
  await page.getByRole('button', { name: /^保\s*存$/ }).click()
  await expect.poll(() => saved?.servItemId).toBe(2)
  await expect(form).toHaveCount(0)
  await page.getByRole('combobox', { name: '状态层级' }).click()
  await choices.filter({ hasText: '二级' }).click()
  await page.getByRole('textbox', { name: '业务状态定义关键字' }).fill('提柜')
  await subtype.click()
  await choices.filter({ hasText: '集装箱' }).click()
  await expect
    .poll(() => query)
    .toMatchObject({
      servKindId: '1',
      servTypeId: '7',
      servItemId: '0',
      statusLevel: '2',
      keyword: '提柜',
      page: '1'
    })
  await filter.getByRole('tab', { name: '派送' }).click()
  await expect.poll(() => query).toMatchObject({ servTypeId: '7', servItemId: '2' })
  await subtype.click()
  await choices.filter({ hasText: '全部业务子类' }).click()
  await expect.poll(() => query).not.toHaveProperty('servTypeId')
  await subtype.click()
  await choices.filter({ hasText: '集装箱' }).click()
  await expect.poll(() => query.servTypeId).toBe('7')
  await page.getByRole('tab', { name: '空运', exact: true }).click()
  await expect(filter.getByRole('tab', { name: '全部' })).toHaveAttribute('aria-selected', 'true')
  await expect(filter.getByRole('tab', { name: '派送' })).toHaveCount(0)
  await expect(filter.getByRole('tab', { name: '空运服务' })).toBeVisible()
  await expect
    .poll(() => query)
    .toMatchObject({ servKindId: '2', statusLevel: '2', keyword: '提柜' })
  expect(query).not.toHaveProperty('servItemId')
  expect(query).not.toHaveProperty('servTypeId')
  await subtype.click()
  await expect(choices).toHaveText(['全部业务子类', '通用', '空运子类'])
})
