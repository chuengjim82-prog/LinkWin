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
})
test('查询失败可重试，删除末页唯一行后回退', async ({ page }) => {
  let failed = true,
    deleted = false
  await page.route('**/base/api/base/currency**', (route) => {
    if (failed) {
      failed = false
      return route.fulfill({ json: { code: 500, message: '模拟查询失败' } })
    }
    if (route.request().method() === 'DELETE') {
      deleted = true
      return route.fulfill({ json: { code: 0 } })
    }
    const second = new URL(route.request().url()).searchParams.get('page') === '2'
    const items = second ? (deleted ? [] : [{ id: 21, code: 'LAST' }]) : [{ id: 1, code: 'FIRST' }]
    return route.fulfill({ json: { code: 0, data: { items, total: deleted ? 20 : 21 } } })
  })
  await page.goto('/currencies')
  await page.getByRole('button', { name: '重新加载' }).click()
  await expect(page.getByText('FIRST')).toBeVisible()
  await page.locator('.ant-pagination-next button').click()
  await expect(page.getByText('LAST')).toBeVisible()
  await page.getByRole('button', { name: '删除' }).click()
  await page.locator('.ant-popconfirm .ant-btn-primary').click()
  await expect(page.getByText('FIRST')).toBeVisible()
  await page.getByRole('button', { name: /新\s*增/ }).click()
  await expect(page.getByRole('dialog').locator('textarea')).toHaveAttribute('rows', '3')
})
test('登录页不请求业务页面模块', async ({ page }) => {
  const requests = []
  page.on('request', (r) => requests.push(r.url()))
  await page.route('**/base/api/auth/refresh', (r) =>
    r.fulfill({ status: 401, json: { code: 401 } })
  )
  await page.goto('/login')
  await expect(page.getByPlaceholder('请输入密码')).toBeVisible()
  expect(requests.some((url) => /\/(Shell|ResourcePage|CgBjQuotePage)\.tsx/.test(url))).toBe(false)
})

test('按国家加载城市，重复打开复用字典', async ({ page }) => {
  const calls = []
  await page.route('**/base/api/base/**', (route) => {
    const url = new URL(route.request().url())
    const path = url.pathname.split('/').at(-1)
    const items =
      path === 'country'
        ? [{ id: 8, cnName: '中国', enName: 'China', code2: 'CN', code3: 'CHN' }]
        : path === 'city'
          ? [{ id: 2, countryId: 8, nameLc: '广州', nameEn: 'Guangzhou' }]
          : [{ id: 1, countryId: 8, cityName: '广州' }]
    if (path === 'city') calls.push(url.searchParams.get('countryId'))
    return route.fulfill({ json: { code: 0, data: { items, total: items.length } } })
  })
  await page.goto('/companies')
  for (let i = 0; i < 2; i++) {
    await page.getByRole('button', { name: '编辑', exact: true }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByText(/Guangzhou/).first()).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
  }
  expect(calls).toEqual(['8'])
})
test('采购报价按当前页回显供应商，支持远程搜索', async ({ page }) => {
  const requests = []
  await page.route(
    (url) => /^\/(base\/|bzss\/)?api\//.test(url.pathname),
    async (route) => {
      const url = new URL(route.request().url())
      if (url.pathname.includes('/auth/')) return route.fallback()
      let items = []
      if (url.pathname.endsWith('/search')) items = [{ id: 1, supplierId: 23, bjCode: 'BJ-001' }]
      if (url.pathname.endsWith('/supplier')) {
        requests.push(url.searchParams)
        items = url.searchParams.has('ids')
          ? [{ id: 23, code: 'S23', nameCn: '回显供应商' }]
          : url.searchParams.get('keyword')
            ? [{ id: 24, code: 'S24', nameCn: '远程结果' }]
            : []
      }
      return route.fulfill({ json: { code: 0, data: { items, total: items.length } } })
    }
  )
  await page.goto('/cg-bj-quotes')
  await expect(page.getByText('S23-回显供应商').first()).toBeVisible()
  expect(requests.some((q) => q.get('ids') === '23')).toBeTruthy()
  const search = page.getByRole('combobox', { name: '供应商' })
  await search.click()
  await search.fill('远程')
  await expect(page.getByText('S24-远程结果').first()).toBeVisible()
  expect(requests.some((q) => q.get('keyword') === '远程')).toBeTruthy()
})

test('按业务类型独立切换产品、子类型和基础服务', async ({ page }) => {
  await page.route('**/bzss/api/base/serv**', (route) => {
    const url = new URL(route.request().url())
    const path = url.pathname.split('/').at(-1)
    const servKindId = Number(url.searchParams.get('servKindId'))
    const items =
      path === 'serv1-kind'
        ? [
            { id: 1, code: 'SEA', nameCn: '海运' },
            { id: 2, code: 'ROAD', nameCn: '陆运' }
          ]
        : [{ id: 11, servKindId, code: 'TEST', nameCn: path + '-' + servKindId }]
    return route.fulfill({ json: { code: 0, data: { items, total: items.length } } })
  })
  async function switchCatalog(name) {
    if (page.viewportSize().width <= 540)
      await page.getByRole('combobox', { name: '服务分类' }).click()
    await page.getByText(name, { exact: true }).click()
  }
  await page.goto('/serv-kinds')
  await expect(page.getByText('serv3-name-1')).toBeVisible()
  await switchCatalog('业务子类型')
  await expect(page.getByText('serv2-type-1')).toBeVisible()
  await page.getByRole('button', { name: /陆运.*ROAD/ }).click()
  await expect(page.getByText('serv2-type-2')).toBeVisible()
  await switchCatalog('基础服务')
  await expect(page.getByText('serv4-item-2')).toBeVisible()
  await page.getByRole('button', { name: '新增基础服务' }).click()
  await expect(page.getByRole('dialog').getByText(/陆运/)).toBeVisible()
})

test('产品组成按产品读取并保存基础服务和执行顺序', async ({ page }) => {
  let saved
  await page.route('**/bzss/api/base/serv**', (route) => {
    const url = new URL(route.request().url())
    const path = url.pathname.split('/').at(-1)
    if (path === 'services' && route.request().method() === 'POST') {
      saved = route.request().postDataJSON()
      return route.fulfill({ json: { code: 0, data: 33 } })
    }
    const items =
      path === 'serv1-kind'
        ? [{ id: 1, nameCn: '海运', code: 'SEA' }]
        : path === 'serv3-name'
          ? [{ id: 7, servKindId: 1, nameCn: '清派', code: 'CD' }]
          : path === 'serv4-item' && url.searchParams.get('servKindId') === '1'
            ? [{ id: 9, servKindId: 1, nameCn: '清关', code: 'CC', isActived: true }]
            : path === 'services-view' && url.searchParams.get('servNameId') === '7' && saved
              ? [{ ...saved, id: 33, servItemNameCn: '清关' }]
              : []
    return route.fulfill({ json: { code: 0, data: { items, total: items.length } } })
  })
  await page.goto('/serv-kinds')
  await page.getByRole('button', { name: /^组\s*成$/ }).click()
  await page.getByRole('button', { name: '新增组成' }).click()
  const editor = page.getByRole('dialog', { name: '新增产品服务组成' })
  await editor.getByRole('combobox').click()
  await page.getByText('清关（CC）').click()
  await editor.locator('.ant-modal-footer .ant-btn-primary').click()
  await expect(page.getByRole('cell', { name: '清关', exact: true })).toBeVisible()
  expect(saved).toMatchObject({ servNameId: 7, servItemId: 9, sortIndex: 1, isActived: true })
})
