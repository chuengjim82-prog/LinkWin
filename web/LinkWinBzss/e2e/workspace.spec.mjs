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
    await page.getByText(name, { exact: true }).filter({ visible: true }).click()
  }
  await page.goto('/serv-kinds')
  await expect(page.getByText('serv3-name-1')).toBeVisible()
  const help = page.getByRole('button', { name: '配置说明' })
  if (page.viewportSize().width >= 1280) {
    const input = await page.getByPlaceholder('请输入关键字').last().boundingBox()
    const link = await help.boundingBox()
    expect(link.x).toBeGreaterThan(input.x + input.width)
    expect(Math.abs(link.y + link.height / 2 - input.y - input.height / 2)).toBeLessThan(2)
  }
  await help.click()
  const guide = page.getByRole('dialog', { name: '产品服务配置说明' })
  await expect(guide.getByText(/集装箱和散装船都能使用/)).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(guide).toBeHidden()
  await switchCatalog('业务子类型')
  await expect(page.getByText('serv2-type-1')).toBeVisible()
  await page.getByRole('button', { name: /陆运.*ROAD/ }).click()
  await expect(page.getByText('serv2-type-2')).toBeVisible()
  await switchCatalog('基础服务')
  await expect(page.getByText('serv4-item-2')).toBeVisible()
  await page.getByRole('button', { name: '新增基础服务' }).click()
  await expect(page.getByRole('dialog').getByText(/陆运/)).toBeVisible()
})

test('产品组成一次追加多项基础服务并保留已有组成', async ({ page }) => {
  const requests = []
  const parts = [
    { id: 32, servNameId: 7, servItemId: 8, servItemNameCn: '头程', sortIndex: 4, isActived: true }
  ]
  await page.route('**/bzss/api/base/serv**', (route) => {
    const url = new URL(route.request().url())
    const path = url.pathname.split('/').at(-1)
    if (url.pathname.endsWith('/services/append/7') && route.request().method() === 'POST') {
      const ids = route.request().postDataJSON()
      requests.push(ids)
      if (requests.length === 1)
        return route.fulfill({ json: { code: 400, message: '模拟保存失败' } })
      for (const id of ids)
        parts.push({
          id: id + 30,
          servNameId: 7,
          servItemId: id,
          servItemNameCn: id === 9 ? '清关' : '派送',
          sortIndex: id - 4,
          isActived: true
        })
      return route.fulfill({ json: { code: 0, data: null } })
    }
    const items =
      path === 'serv1-kind'
        ? [{ id: 1, nameCn: '海运', code: 'SEA' }]
        : path === 'serv3-name'
          ? [{ id: 7, servKindId: 1, nameCn: '清派', code: 'CD' }]
          : path === 'serv4-item' && url.searchParams.get('servKindId') === '1'
            ? [
                { id: 8, servKindId: 1, nameCn: '头程', code: 'FT', isActived: true },
                { id: 9, servKindId: 1, nameCn: '清关', code: 'CC', isActived: true },
                { id: 10, servKindId: 1, nameCn: '派送', code: 'DL', isActived: true },
                { id: 11, servKindId: 1, nameCn: '暂存', code: 'ST', isActived: false }
              ]
            : path === 'services-view' && url.searchParams.get('servNameId') === '7'
              ? parts
              : []
    return route.fulfill({ json: { code: 0, data: { items, total: items.length } } })
  })
  await page.goto('/serv-kinds')
  await page.getByRole('button', { name: /^组\s*成$/ }).click()
  await page.getByRole('button', { name: '新增组成' }).click()
  const editor = page.getByRole('dialog', { name: '新增产品服务组成' })
  const submit = editor.locator('.ant-modal-footer .ant-btn-primary')
  await expect(submit).toBeDisabled()
  await expect(editor.getByRole('checkbox')).toHaveCount(2)
  await editor.getByText('清关（CC）').click()
  await editor.getByText('派送（DL）').click()
  await submit.click()
  await expect(page.getByText('模拟保存失败')).toBeVisible()
  await expect(editor.getByRole('checkbox', { checked: true })).toHaveCount(2)
  await submit.click()
  await expect(editor).toBeHidden()
  await expect(page.getByRole('cell', { name: '头程', exact: true })).toBeVisible()
  await expect(page.getByRole('cell', { name: '清关', exact: true })).toBeVisible()
  await expect(page.getByRole('cell', { name: '派送', exact: true })).toBeVisible()
  expect(requests).toEqual([
    [9, 10],
    [9, 10]
  ])
  await expect(page.getByRole('button', { name: '新增组成' })).toBeDisabled()
  await page.getByRole('button', { name: '编辑产品服务组成 清关' }).click()
  await expect(
    page.getByRole('dialog', { name: '编辑产品服务组成' }).getByRole('spinbutton')
  ).toHaveValue('5')
})

for (const [title, routePath, parentKey] of [
  ['销售报价模板', 'bj-templates', 'xsBjTplId'],
  ['采购报价模板', 'cg-bj-templates', 'cgBjTplId'],
  ['销售报价单', 'bj-quotes', 'xsBjInfoId'],
  ['采购报价单', 'cg-bj-quotes', 'cgBjInfoId']
]) {
  const purchase = parentKey.startsWith('cg')
  const quote = parentKey.endsWith('InfoId')
  const itemPath = quote ? 'bj-items' : 'bj-tpl-items'
  const infoPath = quote ? 'bj-infos' : 'bj-tpl-infos'
  test(title + '分别保存业务子类型和产品，同一产品可用于不同子类型', async ({ page }) => {
    const writes = []
    const kind = { servKindId: 1, isActived: true }
    const lists = {
      'serv1-kind': [{ id: 1, nameCn: '海运' }],
      'serv2-type': [
        { ...kind, id: 11, nameCn: '集装箱' },
        { ...kind, id: 12, nameCn: '散装船' },
        { ...kind, id: 13, nameCn: '整车', servKindId: 2 }
      ],
      'serv3-name': [
        { ...kind, id: 24, nameCn: '已停用', isActived: false, isBuy: true, isSale: true },
        { ...kind, id: 21, nameCn: '清派', isSale: !purchase, isBuy: purchase },
        { ...kind, id: 22, nameCn: '其他方向专用', isSale: purchase, isBuy: !purchase },
        { ...kind, id: 23, nameCn: '陆运产品', isSale: !purchase, isBuy: purchase, servKindId: 2 }
      ],
      'fee-item': [{ id: 31, nameCn: '报关费' }],
      [itemPath]: [],
      'bj-tpl-infos': [{ ...kind, id: 3, bjName: '海运模板' }]
    }
    await page.route('**/bzss/api/**', (route) => {
      const url = new URL(route.request().url())
      if (url.pathname.includes('/bj-')) {
        expect(url.pathname).toContain(purchase ? '/finscg/' : '/finsxs/')
        if (url.pathname.endsWith('/' + itemPath) && route.request().method() === 'GET')
          expect(url.searchParams.get(parentKey)).toBe('7')
      }
      const path = url.pathname.split('/').at(-1)
      const ok = (data) => route.fulfill({ json: { code: 0, data } })
      if (url.pathname.endsWith('/' + infoPath + '/7'))
        return ok({
          ...kind,
          id: 7,
          bjCode: 'T7',
          bjName: title,
          ...(quote
            ? { [purchase ? 'cgBjTplId' : 'xsBjTplId']: 3, statusi: 1, statuss: '草稿' }
            : {})
        })
      if (route.request().method() !== 'GET') {
        const body = route.request().postDataJSON()
        writes.push({ method: route.request().method(), body })
        expect(
          url.pathname.endsWith('/' + itemPath + (route.request().method() === 'PUT' ? '/42' : ''))
        ).toBe(true)
        lists[itemPath] = [{ ...body, id: 42 }]
        return ok(42)
      }
      const items = lists[path] ?? []
      return ok({ items, total: items.length })
    })
    if (quote)
      await page.route('**/base/api/base/currency**', (route) =>
        route.fulfill({ json: { code: 0, data: { items: [], total: 0 } } })
      )
    await page.goto('/' + routePath + '/7')
    await page
      .getByRole('region', { name: /编辑.*报价(模版|单)/ })
      .getByRole('button', { name: /收\s*起$/ })
      .click()
    const add = page.getByRole('button', { name: /新\s*增/ })
    await add.click()
    const dialog = page.getByRole('dialog')
    async function choose(label, value) {
      await dialog.getByRole('combobox', { name: label }).click()
      await expect(page.getByText(/整车|其他方向专用|陆运产品|已停用/)).toHaveCount(0)
      await page
        .locator('.ant-select-dropdown:visible .ant-select-item-option-content')
        .filter({ hasText: value })
        .click()
    }
    await choose('业务子类型', '集装箱')
    await choose('产品服务', '清派')
    await choose('费用项目', '报关费')
    await dialog.getByLabel('单位').fill('票')
    const submit = dialog.locator('.ant-modal-footer .ant-btn-primary')
    await submit.click()
    await expect(page.getByRole('cell', { name: '集装箱' })).toBeVisible()
    await expect(page.getByRole('cell', { name: '清派' })).toBeVisible()
    await page.getByRole('button', { name: '编辑明细' }).click()
    await expect(dialog.getByText('清派', { exact: true })).toBeVisible()
    await choose('业务子类型', '散装船')
    await submit.click()
    await expect(page.getByRole('cell', { name: '散装船' })).toBeVisible()
    expect(writes).toMatchObject([
      {
        method: 'POST',
        body: { [parentKey]: 7, servTypeId: 11, servNameId: 21, feeItemId: 31 }
      },
      { method: 'PUT', body: { [parentKey]: 7, servTypeId: 12, servNameId: 21, feeItemId: 31 } }
    ])
    await add.click()
    await expect(dialog.getByText('清派', { exact: true })).toHaveCount(0)
  })
}
