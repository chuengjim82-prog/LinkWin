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
    await page.getByRole('button', { name: /^编辑公司主体/ }).click()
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

function sheetEditor(page, name) {
  return page.getByRole(page.viewportSize().width >= 768 ? 'dialog' : 'region', {
    name,
    exact: true
  })
}

function listRow(page) {
  return page.viewportSize().width >= 768 ? 'tbody tr[data-row-key]' : 'article'
}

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
        : [
            { id: 11, servKindId, code: 'TEST', nameCn: path + '-' + servKindId },
            { id: 12, servKindId, code: 'OTHER', nameCn: '其他服务' }
          ]
    return route.fulfill({ json: { code: 0, data: { items, total: items.length } } })
  })
  async function switchCatalog(name) {
    await page.getByText(name, { exact: true }).filter({ visible: true }).click()
  }
  await page.goto('/serv-kinds')
  await expect(page.locator(listRow(page)).getByText('serv3-name-1')).toBeVisible()
  const categories = page.locator('#service-catalog > [aria-label="服务分类"]')
  await expect(categories).toBeVisible()
  const bar = await categories.boundingBox()
  const search = await page.getByRole('textbox', { name: '产品服务关键字' }).boundingBox()
  expect(bar.y + bar.height).toBeLessThanOrEqual(search.y)
  expect(bar.width).toBeCloseTo((await page.locator('#service-catalog').boundingBox()).width, 0)
  const help = page.getByRole('button', { name: '配置说明' })
  const picker = page.getByRole('tab', { name: '海运' })
  const top = await picker.boundingBox()
  const link = await help.boundingBox()
  expect(Math.abs(link.y + link.height / 2 - top.y - top.height / 2)).toBeLessThan(2)
  const cards = page.locator(listRow(page))
  await expect(cards).toHaveCount(2)
  const first = await cards.nth(0).boundingBox()
  const second = await cards.nth(1).boundingBox()
  expect(second.y).toBeGreaterThanOrEqual(first.y + first.height)
  expect(second.x).toBe(first.x)
  expect(first.width).toBeGreaterThan((await page.getByRole('main').boundingBox()).width * 0.8)
  async function checkGuide(title, text) {
    await help.click()
    const guide = page.getByRole('dialog', { name: title + '配置说明', exact: true })
    await expect(guide.getByText(text)).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(guide).toBeHidden()
  }
  await checkGuide('产品服务', /集装箱和散装船都能使用/)
  await switchCatalog('业务子类')
  await expect(page.locator(listRow(page)).getByText('serv2-type-1')).toBeVisible()
  await checkGuide('业务子类', '如何新增业务子类')
  await expect(picker).toHaveAttribute('aria-selected', 'true')
  const road = page.getByRole('tab', { name: '陆运' })
  await road.click()
  await expect(road).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByText('serv2-type-2')).toBeVisible()
  await switchCatalog('基础服务')
  await expect(page.locator(listRow(page)).getByText('serv4-item-2')).toBeVisible()
  await checkGuide('基础服务', '如何添加并复用基础服务')
  await page.getByRole('button', { name: '新增基础服务' }).click()
  await expect(sheetEditor(page, '新增基础服务').getByText(/陆运/)).toBeVisible()
})

test('产品组成一次追加多项基础服务并保留已有组成', async ({ page }) => {
  const requests = []
  const parts = [
    { id: 32, servNameId: 7, servItemId: 8, servItemNameCn: '头程', sortIndex: 4, isActived: true }
  ]
  await page.route('**/bzss/api/base/serv**', (route) => {
    const url = new URL(route.request().url())
    const path = url.pathname.split('/').at(-1)
    if (route.request().method() === 'PUT' && url.pathname.endsWith('/services/39'))
      return route.fulfill({ json: { code: 0 } })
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
          ? [
              {
                id: 7,
                servKindId: 1,
                nameCn: '清派',
                code: 'CD',
                nameEn: 'Customs clearance and delivery',
                isActived: true,
                isSale: true,
                isBuy: true,
                sortIndex: 1
              }
            ]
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
  const compose = page.getByRole('button', { name: /^组\s*成$/ })
  await expect(compose).toBeInViewport({ ratio: 1 })
  await expect(page.getByRole('button', { name: '删除产品服务 清派' })).toBeInViewport({ ratio: 1 })
  await compose.click()
  const partsView = sheetEditor(page, '清派 · 产品服务组成')
  await expect(partsView).toBeVisible()
  const desktop = page.viewportSize().width >= 768
  if (desktop) {
    await expect(partsView).toHaveCSS('width', '640px')
    await expect(compose).toBeVisible()
    await page.mouse.click(60, 180)
    await expect(partsView).toBeVisible()
  } else {
    await expect(compose).toBeHidden()
  }
  await partsView.getByRole('button', { name: '新增组成' }).click()
  const editor = sheetEditor(page, '新增产品服务组成')
  const submit = editor.getByRole('button', { name: /添\s*加/ })
  await expect(submit).toBeDisabled()
  await expect(editor.getByRole('checkbox', { name: /清关|派送/ })).toHaveCount(2)
  await editor.getByText('清关（CC）').click()
  await editor.getByText('派送（DL）').click()
  await submit.click()
  await expect(editor.getByText('模拟保存失败')).toBeVisible()
  await expect(editor.getByRole('checkbox', { checked: true })).toHaveCount(2)
  await editor.getByRole('checkbox', { name: '保存后继续新增' }).check()
  await submit.click()
  await expect(editor).toBeHidden()
  const cards = partsView.getByRole('article')
  await expect(cards).toHaveCount(3)
  await expect(cards.first()).toContainText('执行顺序 4')
  await expect(cards.first()).toContainText('启用')
  await expect(partsView.getByRole('table')).toHaveCount(0)
  await expect(page.getByText('头程', { exact: true })).toBeVisible()
  await expect(page.getByText('清关', { exact: true })).toBeVisible()
  await expect(page.getByText('派送', { exact: true })).toBeVisible()
  expect(requests).toEqual([
    [9, 10],
    [9, 10]
  ])
  await expect(page.getByRole('button', { name: '新增组成' })).toBeDisabled()
  await page.getByRole('button', { name: '编辑产品服务组成 清关' }).click()
  await expect(sheetEditor(page, '编辑产品服务组成').getByRole('spinbutton')).toHaveValue('5')
  await sheetEditor(page, '编辑产品服务组成')
    .getByRole('button', { name: /更多设置/ })
    .click()
  await sheetEditor(page, '编辑产品服务组成').locator('textarea').fill('组成已修改')
  await sheetEditor(page, '编辑产品服务组成')
    .getByRole('button', { name: /^保\s*存$/ })
    .click()
  await expect(partsView.getByText('组成已修改')).toBeVisible()
  await expect(partsView).toBeVisible()
  if (desktop) await partsView.locator('.ant-drawer-close').click()
  else await partsView.getByRole('button', { name: /^返\s*回$/ }).click()
  await expect(partsView).toBeHidden()
  await expect(compose).toBeVisible()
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
  test(title + '返回原页保留筛选且不重查', async ({ page }) => {
    const reads = []
    const row = {
      id: 7,
      bjName: title,
      bjCode: 'T7',
      servKindId: 1,
      servTypeId: 11,
      isActived: true,
      statusi: 1
    }
    await page.route('**/{bzss,base}/api/**', (route) => {
      const path = new URL(route.request().url()).pathname
      if (path.includes('/auth/')) return route.fallback()
      const search = path.endsWith('/search')
      const info = path.endsWith('/' + infoPath + '/7')
      if (search || info || path.endsWith('/' + itemPath)) reads.push(path)
      if (path.endsWith('/' + itemPath)) {
        const items = Array.from({ length: 20 }, (_, i) => ({ id: i + 1, unit: '票', price: i }))
        return route.fulfill({ json: { code: 0, data: { items, total: items.length } } })
      }
      return route.fulfill({
        json: { code: 0, data: info ? row : { items: search ? [row] : [], total: search ? 1 : 0 } }
      })
    })
    await page.goto('/' + routePath)
    const edit = page.getByRole('button', { name: '编辑', exact: true })
    await expect(edit).toBeVisible()
    const draft = page.getByRole('textbox', { name: quote ? '报价名称' : '模板名称' })
    await draft.fill('筛选草稿')
    const initial = reads.length
    const back = page.getByRole('button', { name: '返回列表' })
    await page.locator('[data-action="create"]').click()
    const create = sheetEditor(page, '新增' + title)
    await expect(create).toBeVisible()
    if (page.viewportSize().width >= 768) {
      await expect(create).toHaveCSS('width', '520px')
      await expect(edit).toBeVisible()
    } else await expect(edit).toBeHidden()
    await create.getByRole('button', { name: /取\s*消/ }).click()
    await expect(create).toBeHidden()
    await expect(draft).toHaveValue('筛选草稿')
    await edit.click()
    const add = page.getByRole('button', { name: '新增报价明细' })
    await expect(add).toBeEnabled()
    const loaded = reads.length
    await add.click()
    await sheetEditor(page, '新增报价明细')
      .getByRole('button', { name: /取\s*消/ })
      .click()
    await expect(add).toBeEnabled()
    const last = page.getByRole('button', { name: '编辑明细' }).last()
    await last.scrollIntoViewIfNeeded()
    const scroll = () => page.locator('main').evaluate((el) => el.scrollTop)
    const top = await scroll()
    expect(top).toBeGreaterThan(0)
    await last.click()
    const editor = sheetEditor(page, '编辑报价明细')
    await expect(editor).toBeVisible()
    if (page.viewportSize().width >= 768) expect(await scroll()).toBe(top)
    await editor.getByRole('button', { name: /取\s*消/ }).click()
    await expect(editor).toBeHidden()
    await expect.poll(scroll).toBe(top)
    await back.click()
    await expect(draft).toHaveValue('筛选草稿')
    await expect(edit).toBeVisible()
    expect(reads.filter((p) => p.endsWith('/search'))).toHaveLength(initial)
    expect(reads).toHaveLength(loaded)
  })
  test(title + '新增主表联动业务子类', async ({ page }) => {
    const writes = []
    const lists = {
      'serv1-kind': [
        { id: 1, nameCn: '海运', code: 'HY' },
        { id: 2, nameCn: '陆运', code: 'LY' }
      ],
      'serv2-type': [
        { id: 11, servKindId: 1, nameCn: '集装箱', isActived: true },
        { id: 12, servKindId: 2, nameCn: '整车', isActived: true }
      ],
      'bj-tpl-infos': [{ id: 3, bjName: '海运模板', servKindId: 1, servTypeId: 11 }],
      [purchase ? 'supplier' : 'customer']: [{ id: 2, nameCn: '测试公司', code: 'TEST' }]
    }
    await page.route('**/{bzss,base}/api/**', (route) => {
      const path = new URL(route.request().url()).pathname
      if (path.includes('/auth/')) return route.fallback()
      const ok = (data) => route.fulfill({ json: { code: 0, data } })
      if (path.endsWith('/' + infoPath) && route.request().method() === 'POST') {
        writes.push(route.request().postDataJSON())
        return ok(7)
      }
      if (path.endsWith('/' + infoPath + '/7')) return ok({ ...writes[0], id: 7 })
      const items = lists[path.split('/').at(-1)] ?? []
      return ok({ items, total: items.length })
    })
    await page.goto('/' + routePath + '/new')
    const form = sheetEditor(page, '新增' + title)
    async function choose(label, text) {
      await form.getByRole('combobox', { name: label }).click()
      await page
        .locator('.ant-select-dropdown:visible .ant-select-item-option-content')
        .filter({ hasText: text })
        .click()
    }
    if (quote) {
      await choose(purchase ? '供应商' : '客户', '测试公司')
      await choose('报价模板', '海运模板')
    } else {
      await form.getByLabel('模板单号').fill('T7')
      await form.getByLabel('模板名称').fill('模板测试')
      await choose('业务类型', '海运')
      await choose('业务子类', '集装箱')
    }
    await expect(form.getByTitle('集装箱')).toBeVisible()
    if (!quote) {
      await choose('业务类型', '陆运')
      await expect(form.getByTitle('集装箱')).toHaveCount(0)
      await choose('业务子类', '整车')
    }
    await form.getByRole('button', { name: /^保\s*存$/ }).click()
    await expect(page).toHaveURL('/' + routePath + '/7')
    expect(writes).toMatchObject([{ servKindId: quote ? 1 : 2, servTypeId: quote ? 11 : 12 }])
  })
  test(title + '编辑资料取消、刷新和保存', async ({ page }) => {
    const path = '/' + routePath + '/7'
    const record = {
      id: 7,
      bjCode: 'T7',
      bjName: title,
      servKindId: 1,
      servTypeId: 11,
      isActived: true,
      [purchase ? 'supplierId' : 'customerId']: 2,
      [purchase ? 'cgBjTplId' : 'xsBjTplId']: 3,
      currency: 'CNY',
      settType: 'Ticket',
      statusi: 1,
      statuss: '草稿',
      quoDate: '2026-12-01',
      begDate: '2026-12-01',
      endDate: '2026-12-31'
    }
    const writes = []
    const reads = []
    await page.route('**/{bzss,base}/api/**', (route) => {
      const url = new URL(route.request().url())
      if (url.pathname.includes('/auth/')) return route.fallback()
      if (
        route.request().method() === 'GET' &&
        (url.pathname.endsWith('/' + infoPath + '/7') || url.pathname.endsWith('/' + itemPath))
      )
        reads.push(url.pathname)
      const ok = (data) => route.fulfill({ json: { code: 0, data } })
      if (url.pathname.endsWith('/' + infoPath + '/7')) {
        if (route.request().method() === 'PUT') {
          const body = route.request().postDataJSON()
          writes.push(body)
          Object.assign(record, body, { servTypeId: body.servTypeId ?? 0 })
        }
        return ok(record)
      }
      if (url.pathname.endsWith('/serv2-type'))
        return ok({
          items: [
            { id: 11, nameCn: '集装箱', servKindId: 1, isActived: true },
            { id: 12, nameCn: '散装船', servKindId: 1, isActived: true },
            { id: 13, nameCn: '整车', servKindId: 2, isActived: true },
            { id: 14, nameCn: '停用', servKindId: 1, isActived: false }
          ],
          total: 4
        })
      return ok({ items: [], total: 0 })
    })
    await page.goto(path)
    const edit = page.getByRole('button', { name: '编辑资料' })
    await expect(edit).toBeEnabled()
    const initialReads = reads.length
    expect(initialReads).toBeGreaterThanOrEqual(2)
    await edit.click()
    await expect(page).toHaveURL(path + '/edit')
    const desktop = page.viewportSize().width >= 768
    if (desktop) {
      await expect(sheetEditor(page, '编辑' + title)).toHaveCSS('width', '520px')
      await expect(page.getByRole('button', { name: '新增报价明细' })).toBeVisible()
    } else await expect(page.getByRole('dialog')).toHaveCount(0)
    const name = page.getByLabel(quote ? '报价名称' : '模板名称')
    await name.fill('直接返回')
    if (desktop) await page.locator('.ant-drawer-close').click()
    else await page.getByRole('button', { name: /^返\s*回$/ }).click()
    await expect(page).toHaveURL(path)
    await expect(edit).toBeEnabled()
    await edit.click()
    await expect(name).toHaveValue(title)
    await name.fill('未保存')
    await page.getByRole('button', { name: /取\s*消/ }).click()
    await expect(page).toHaveURL(path)
    await edit.click()
    await expect(name).toHaveValue(title)
    expect(writes).toHaveLength(0)
    expect(reads).toHaveLength(initialReads)
    await page.reload()
    await expect(name).toHaveValue(title)
    const afterReload = reads.length
    const save = page.getByRole('button', { name: /^保\s*存$/ })
    await expect(save).toBeInViewport()
    expect(
      await page.locator('main').evaluate((el) => el.scrollWidth - el.clientWidth)
    ).toBeLessThanOrEqual(1)
    const sheet = sheetEditor(page, '编辑' + title)
    await expect(sheet.getByText('集装箱', { exact: true })).toBeVisible()
    await sheet.getByRole('combobox', { name: '业务子类' }).click()
    const options = page.locator('.ant-select-dropdown:visible .ant-select-item-option-content')
    await expect(options).toHaveText(['集装箱', '散装船'])
    await options.filter({ hasText: '散装船' }).click()
    await name.fill('已修改')
    await save.click()
    await expect(page).toHaveURL(path)
    await expect(page.getByRole('heading', { name: '已修改' })).toBeVisible()
    expect(writes).toMatchObject([
      { bjName: '已修改', bjCode: 'T7', servKindId: 1, servTypeId: 12 }
    ])
    await edit.click()
    await expect(name).toHaveValue('已修改')
    expect(reads).toHaveLength(afterReload)
    const subtype = sheet.locator('.ant-form-item').filter({ hasText: '业务子类' })
    await subtype.hover()
    await subtype.locator('.ant-select-clear').click()
    await save.click()
    await expect(page).toHaveURL(path)
    expect(writes[1].servTypeId ?? 0).toBe(0)
    await edit.click()
    await expect(sheet.getByText('请选择业务子类（可选）')).toBeVisible()
  })
  test(title + '业务子类仅在主表，明细只选择产品和费用', async ({ page }) => {
    let itemReads = 0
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
        if (url.pathname.endsWith('/' + itemPath) && route.request().method() === 'GET') {
          itemReads++
          expect(url.searchParams.get(parentKey)).toBe('7')
        }
      }
      const path = url.pathname.split('/').at(-1)
      const ok = (data) => route.fulfill({ json: { code: 0, data } })
      if (url.pathname.endsWith('/' + infoPath + '/7'))
        return ok({
          ...kind,
          id: 7,
          servTypeId: 11,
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
    const add = page.getByRole('button', { name: '新增报价明细' })
    await add.click()
    let dialog = sheetEditor(page, '新增报价明细')
    await expect(dialog).toBeVisible()
    if (page.viewportSize().width >= 768) {
      await expect(dialog).toHaveCSS('width', '520px')
      await expect(add).toBeVisible()
    } else {
      await expect(page.getByRole('dialog')).toHaveCount(0)
      await expect(add).toHaveCount(0)
    }
    const save = () => dialog.getByRole('button', { name: /^保\s*存$/ })
    await expect(save()).toBeInViewport()
    await save().click()
    await expect(dialog.getByText('请输入单位')).toBeVisible()
    async function choose(label, value) {
      await dialog.getByRole('combobox', { name: label }).click()
      await expect(page.getByText(/整车|其他方向专用|陆运产品|已停用/)).toHaveCount(0)
      await page
        .locator('.ant-select-dropdown:visible .ant-select-item-option-content')
        .filter({ hasText: value })
        .click()
    }
    await expect(dialog.getByLabel('业务子类')).toHaveCount(0)
    await choose('产品服务', '清派')
    await choose('费用项目', '报关费')
    const beforeAdd = itemReads
    await dialog.getByLabel('单位').fill('票')
    await save().click()
    await expect(page.getByText('报关费', { exact: true })).toBeVisible()
    expect(itemReads).toBe(beforeAdd)
    await expect(page.getByText('集装箱', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: '编辑明细' }).click()
    dialog = sheetEditor(page, '编辑报价明细')
    await expect(dialog).toBeVisible()
    await page.reload()
    await expect(dialog.getByLabel('单位')).toHaveValue('票')
    await expect(dialog.getByText('清派', { exact: true })).toBeVisible()
    await expect(dialog.getByLabel('业务子类')).toHaveCount(0)
    const beforeEdit = itemReads
    await dialog.getByLabel('单位').fill('箱')
    await dialog.getByLabel('保存后继续新增').check()
    await save().click()
    dialog = sheetEditor(page, '新增报价明细')
    await expect(dialog.getByLabel('单位')).toHaveValue('')
    await expect(dialog.getByLabel('保存后继续新增')).toBeChecked()
    await dialog.getByRole('button', { name: /取\s*消/ }).click()
    await expect(page.getByText(/数量 .*箱/)).toBeVisible()
    expect(itemReads).toBe(beforeEdit)
    for (const write of writes) expect(write.body).not.toHaveProperty('servTypeId')
    expect(writes).toMatchObject([
      {
        method: 'POST',
        body: { [parentKey]: 7, unit: '票', servNameId: 21, feeItemId: 31 }
      },
      { method: 'PUT', body: { [parentKey]: 7, unit: '箱', servNameId: 21, feeItemId: 31 } }
    ])
    await add.click()
    dialog = sheetEditor(page, '新增报价明细')
    await expect(dialog.getByLabel('单位')).toHaveValue('')
    await expect(dialog.getByText('清派', { exact: true })).toHaveCount(0)
  })
}

test('服务新增和编辑适配抽屉和手机页面，支持返回、刷新和保存', async ({ page }) => {
  const desktop = page.viewportSize().width >= 768
  const writes = []
  let listReads = 0
  await page.route('**/bzss/api/base/serv**', (route) => {
    const req = route.request()
    if (req.method() !== 'GET') {
      writes.push([req.method(), req.postDataJSON()])
      return route.fulfill({ json: { code: 0, data: 10 } })
    }
    if (req.url().includes('serv3-name?')) listReads++
    const kind = req.url().includes('serv1-kind')
    const items = [
      {
        id: kind ? 1 : 9,
        servKindId: 1,
        code: kind ? 'HY' : 'CD',
        nameCn: kind ? '海运' : '清派',
        nameEn: kind ? 'Sea' : 'Delivery',
        sortIndex: 1,
        isActived: true
      }
    ]
    return route.fulfill({ json: { code: 0, data: { items, total: 1 } } })
  })
  await page.goto('/serv-kinds')
  const button = (name) => page.getByRole('button', { name })
  const heading = (name) => page.getByRole('heading', { name })
  const save = button(/^保\s*存$/)
  await button('新增产品服务').click()
  await expect(heading('新增产品服务')).toBeVisible()
  const editor = sheetEditor(page, '新增产品服务')
  await expect(editor).toBeVisible()
  if (desktop) {
    await expect(editor).toHaveCSS('width', '520px')
    await expect(page.locator(listRow(page))).toBeVisible()
    await page.mouse.click(100, 180)
    await expect(editor).toBeVisible()
  } else {
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.getByRole('article')).toHaveCount(0)
  }
  await expect(save).toBeInViewport({ ratio: 1 })
  await save.click()
  await expect(page.getByText('请填写编码')).toBeVisible()
  const readsBeforeCreate = listReads
  await page.getByPlaceholder('请输入编码').fill('EXP')
  await page.getByPlaceholder('请输入中文名').fill('快运')
  await page.getByPlaceholder('请输入英文名').fill('Express')
  await save.click()
  await expect(button('编辑产品服务 快运')).toBeVisible()
  expect(listReads).toBe(readsBeforeCreate)
  await button('编辑产品服务 清派').click()
  await page.reload()
  await expect(sheetEditor(page, '编辑产品服务').getByPlaceholder('请输入编码')).toHaveValue('CD')
  const readsBeforeSave = listReads
  await page.getByPlaceholder('请输入中文名').fill('清关派送')
  await sheetEditor(page, '编辑产品服务').getByLabel('保存后继续新增').check()
  await save.click()
  await expect(editor.getByPlaceholder('请输入编码')).toHaveValue('')
  await expect(editor.getByLabel('保存后继续新增')).toBeChecked()
  await editor.getByRole('button', { name: /取\s*消/ }).click()
  await expect(heading('编辑产品服务')).toBeHidden()
  await expect(button('新增产品服务')).toBeVisible()
  await expect(button('编辑产品服务 清关派送')).toBeVisible()
  expect(listReads).toBe(readsBeforeSave)
  expect(writes).toEqual([
    ['POST', expect.objectContaining({ servKindId: 1, code: 'EXP' })],
    ['PUT', expect.objectContaining({ nameCn: '清关派送' })]
  ])
  for (const title of ['基础服务', '业务子类']) {
    await page.getByText(title, { exact: true }).filter({ visible: true }).click()
    await button('编辑' + title + ' 清派').click()
    await expect(heading('编辑' + title)).toBeVisible()
    await page.goBack()
    await button('新增' + title).click()
    await expect(heading('新增' + title)).toBeVisible()
    await button(/^取\s*消$/).click()
  }
  await button('管理业务类型').click()
  await button('编辑业务类型 海运').click()
  await expect(heading('编辑业务类型')).toBeVisible()
  if (desktop) await page.locator('.ant-drawer-close').click()
  else await button(/^返\s*回$/).click()
  await button('新增业务类型').click()
  await expect(sheetEditor(page, '新增业务类型')).toBeVisible()
})

async function mockKindLanguages(page) {
  const langs = ['zh', 'en', 'ar', 'fr'].map((langCode, index) => ({
    language: index + 1,
    langCode,
    langName: ['中文', 'English', 'العربية', 'Français'][index],
    isFromRtl: index === 2,
    isDefault: index === 0
  }))
  await page.route('**/base/api/auth/refresh', (route) =>
    route.fulfill({
      json: {
        code: 0,
        data: {
          userName: 'test',
          nickName: '测试',
          token: 'mock',
          expiresIn: 3600,
          ...langs[0]
        }
      }
    })
  )
  await page.route('**/base/api/auth/languages', (route) =>
    route.fulfill({ json: { code: 0, data: langs } })
  )
}

test('选项类别动态名称、排序及保存后局部更新', async ({ page }) => {
  await mockKindLanguages(page)
  const writes = []
  await page.route('**/bzss/api/basc/option-kinds**', (route) => {
    const req = route.request()
    if (req.method() === 'GET')
      return route.fulfill({ json: { code: 0, data: { items: [], total: 0 } } })
    writes.push([req.method(), req.postDataJSON()])
    return route.fulfill({ json: { code: 0, data: 9 } })
  })
  await page.goto('/options')
  await page.getByRole('button', { name: '新增选项类别' }).click()
  const form = sheetEditor(page, '新增选项类别')
  await form.getByPlaceholder('请输入类别编码').fill('MODE')
  await form.locator('input[lang=zh]').fill('运输方式')
  await form.locator('input[lang=en]').fill('Transport')
  await expect(form.locator('input[lang=ar]')).toHaveAttribute('dir', 'rtl')
  await form.locator('input[lang=ar]').fill('النقل')
  await form.locator('input[lang=fr]').fill('Livraison')
  await form.getByRole('spinbutton').fill('8')
  await form.getByRole('button', { name: /保\s*存/ }).click()
  await expect(page.getByText('Livraison', { exact: true })).toBeVisible()
  expect(writes[0]).toEqual([
    'POST',
    {
      kindCode: 'MODE',
      sortIndex: 8,
      names: { zh: '运输方式', en: 'Transport', ar: 'النقل', fr: 'Livraison' },
      remark: null
    }
  ])
  await page.getByLabel('选项类别关键字').fill('Livraison')
  await page.getByRole('button', { name: '查询选项类别' }).click()
  await page.getByRole('button', { name: '编辑选项类别 运输方式' }).click()
  const edit = sheetEditor(page, '编辑选项类别')
  await expect(edit.locator('input[lang=fr]')).toHaveValue('Livraison')
  await edit.locator('input[lang=en]').fill('')
  await edit.getByRole('button', { name: /保\s*存/ }).click()
  await expect(edit).toBeHidden()
  expect(writes[1]).toMatchObject(['PUT', { names: { en: null, fr: 'Livraison' }, sortIndex: 8 }])
  await expect(page.getByLabel('选项类别关键字')).toHaveValue('Livraison')
})

test('选项类别进入项目列表，新增项目并返回筛选结果', async ({ page }) => {
  await mockKindLanguages(page)
  const types = [
    {
      id: 1,
      names: { zh: '运输方式', en: 'Transport', ar: 'النقل' },
      kindCode: 'MODE',
      sortIndex: 1
    },
    { id: 2, names: { zh: '其他类别' }, kindCode: 'OTHER', sortIndex: 0 }
  ]
  const items = [
    { id: 11, kindId: 1, nameCn: '海运', itemCode: 'HY', sortIndex: 0, remark: '海上运输' }
  ]
  await page.route('**/bzss/api/basc/option-**', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    if (url.pathname.endsWith('option-kinds'))
      return route.fulfill({ json: { code: 0, data: { items: types, total: types.length } } })
    if (request.method() === 'POST') {
      items.push({ id: 12, ...request.postDataJSON() })
      return route.fulfill({ json: { code: 0, data: 12 } })
    }
    if (request.method() === 'PUT') {
      const id = Number(url.pathname.split('/').pop())
      Object.assign(
        items.find((row) => row.id === id),
        request.postDataJSON()
      )
      return route.fulfill({ json: { code: 0 } })
    }
    const rows = items.filter((row) => String(row.kindId) === url.searchParams.get('kindId'))
    return route.fulfill({ json: { code: 0, data: { items: rows, total: rows.length } } })
  })
  await page.goto('/options')
  const button = (name) => page.getByRole('button', { name, exact: true })
  const optionRow = page.viewportSize().width >= 768 ? 'tbody tr[data-row-key]' : 'article'
  await expect(page.locator(optionRow).filter({ hasText: '运输方式' })).toBeVisible()
  await button('编辑选项类别 运输方式').click()
  await expect(sheetEditor(page, '编辑选项类别').locator('input[lang=zh]')).toHaveValue('运输方式')
  await expect(sheetEditor(page, '编辑选项类别').getByPlaceholder('请输入类别编码')).toHaveValue(
    'MODE'
  )
  await expect(sheetEditor(page, '编辑选项类别').locator('input[lang=ar]')).toHaveValue('النقل')
  await page.goBack()
  await page.getByLabel('选项类别关键字').fill('MODE')
  await button('查询选项类别').click()
  await expect(page.getByText('其他类别')).toBeHidden()
  await button('选项项目 运输方式').click()
  const panel = sheetEditor(page, '运输方式 · 选项项目')
  await expect(panel.locator(optionRow)).toContainText('海上运输')
  await expect(panel.locator('.ant-pagination')).toBeInViewport()
  await button('新增选项项目').click()
  const form = sheetEditor(page, '新增选项项目')
  await form.getByPlaceholder('请输入项编码').fill('KY')
  await form.getByPlaceholder('请输入中文名').fill('空运')
  await form.getByPlaceholder('请输入英文名').fill('Air')
  await form.getByPlaceholder('请输入阿文名').fill('جوي')
  await form.getByLabel('保存后继续新增').check()
  await form.getByRole('button', { name: /保\s*存/ }).click()
  await expect(form.getByPlaceholder('请输入项编码')).toHaveValue('')
  await expect(form.getByLabel('保存后继续新增')).toBeChecked()
  await form.getByRole('button', { name: /取\s*消/ }).click()
  await expect(panel.locator(optionRow)).toHaveCount(2)
  expect(items[1]).toMatchObject({
    kindId: 1,
    itemCode: 'KY',
    nameCn: '空运',
    nameEn: 'Air',
    nameAr: 'جوي',
    sortIndex: 0
  })
  await expect(panel.getByText('جوي')).toBeVisible()
  await button('编辑选项项目 空运').click()
  await expect(sheetEditor(page, '编辑选项项目').getByPlaceholder('请输入项编码')).toHaveValue('KY')
  await page.goBack()
  await expect(panel).toBeVisible()
  await page.goBack()
  await expect(page.getByLabel('选项类别关键字')).toHaveValue('MODE')
  await expect(page.getByText('其他类别')).toBeHidden()

  await button('选项项目 运输方式').click()
  await button('编辑选项项目 空运').click()
  const editor = sheetEditor(page, '编辑选项项目')
  await editor.locator('.ant-select').click()
  await page.locator('.ant-select-item-option').filter({ hasText: '其他类别' }).click()
  await editor.getByRole('button', { name: /保\s*存/ }).click()
  const moved = sheetEditor(page, '其他类别 · 选项项目')
  await expect(moved.locator(optionRow)).toContainText('空运')
  await expect(moved.locator(optionRow)).toHaveCount(1)
})

test('筛选后保存产品服务保留列表位置，后台同步时不遮挡列表', async ({ page }) => {
  const rows = Array.from({ length: 18 }, (_, index) => ({
    id: index + 1,
    servKindId: 1,
    code: 'P' + index,
    nameCn: '产品' + index,
    nameEn: 'Product' + index,
    sortIndex: index
  }))
  const sync = Promise.withResolvers()
  let saved = false
  await page.route('**/bzss/api/base/serv**', async (route) => {
    const request = route.request()
    if (request.method() === 'POST') return route.fulfill({ json: { code: 0, data: 23 } })
    if (request.method() === 'PUT') {
      Object.assign(rows[14], request.postDataJSON())
      saved = true
      return route.fulfill({ json: { code: 0 } })
    }
    const kind = request.url().includes('serv1-kind')
    if (!kind && saved) await sync.promise
    const items = kind ? [{ id: 1, nameCn: '海运', code: 'HY' }] : rows
    return route.fulfill({ json: { code: 0, data: { items, total: items.length } } })
  })
  await page.goto('/serv-kinds')
  const search = page.getByLabel('产品服务关键字')
  await search.fill('产品')
  await search.press('Enter')
  const edit = page.getByRole('button', { name: '编辑产品服务 产品14' })
  await edit.scrollIntoViewIfNeeded()
  await edit.click()
  await page.getByPlaceholder('请输入中文名').fill('产品修改后')
  const refresh = page.waitForRequest(
    (r) => r.method() === 'GET' && r.url().includes('serv3-name?') && saved
  )
  await page.getByRole('button', { name: /^保\s*存$/ }).click()
  const request = await refresh
  const updated = page.getByRole('button', { name: '编辑产品服务 产品修改后' })
  try {
    await expect(search).toHaveValue('产品')
    await expect(page.getByText('正在加载')).toBeHidden()
    await expect(updated).toBeInViewport()
  } finally {
    sync.resolve()
  }
  await request.response()
  await expect(updated).toBeInViewport()
  await page.getByRole('button', { name: '新增产品服务' }).click()
  await page.getByPlaceholder('请输入编码').fill('NEW')
  await page.getByPlaceholder('请输入中文名').fill('快运')
  await page.getByPlaceholder('请输入英文名').fill('Express')
  const afterAdd = page.waitForResponse((r) => r.url().includes('serv3-name?'))
  await page.getByRole('button', { name: /^保\s*存$/ }).click()
  expect(new URL((await afterAdd).url()).searchParams.get('keyword')).toBe('产品')
  await expect(search).toHaveValue('产品')
  await expect(updated).toBeInViewport()
  await expect(page.getByRole('button', { name: '编辑产品服务 快运' })).toHaveCount(0)
})

test('业务类型新增和编辑只更新本地列表', async ({ page }) => {
  let reads = 0
  await page.route('**/bzss/api/base/serv**', (route) => {
    const req = route.request()
    if (req.method() !== 'GET') return route.fulfill({ json: { code: 0, data: 2 } })
    reads++
    const items = req.url().includes('serv1-kind')
      ? [{ id: 1, code: 'HY', nameCn: '海运', nameEn: 'Sea', sortIndex: 1 }]
      : []
    return route.fulfill({ json: { code: 0, data: { items, total: items.length } } })
  })
  await page.goto('/serv-kinds')
  const button = (name) => page.getByRole('button', { name })
  await expect(button('新增产品服务')).toBeEnabled()
  await button('管理业务类型').click()
  const before = reads
  await button('新增业务类型').click()
  await page.getByPlaceholder('请输入编码').fill('KY')
  await page.getByPlaceholder('请输入英文名').fill('Air')
  await page.getByPlaceholder('请输入中文名').fill('空运')
  await button(/^保\s*存$/).click()
  await button('编辑业务类型 空运').click()
  await page.getByPlaceholder('请输入中文名').fill('航空')
  await button(/^保\s*存$/).click()
  await expect(button('编辑业务类型 航空')).toBeVisible()
  expect(reads).toBe(before)
})

for (const [path, title] of [
  ['serv4-item-attns', '附件'],
  ['serv4-item-costs', '费用'],
  ['fee-items', '费用项目']
]) {
  test(title + '新增及编辑保留列表且不重复查询', async ({ page }) => {
    const reads = []
    await page.route('**/bzss/api/**', (route) => {
      const req = route.request()
      const key = new URL(req.url()).pathname.split('/').at(-1)
      if (req.method() !== 'GET') return route.fulfill({ json: { code: 0, data: 22 } })
      const items =
        {
          'serv1-kind': [{ id: 1, code: 'HY', nameCn: '海运' }],
          'serv4-item': [{ id: 2, servKindId: 1, nameCn: '清关', code: 'CG' }],
          'fee-unit': [
            { id: 9, nameCn: '票', nameEn: 'Shipment', nameAr: 'شحنة', isActived: true }
          ],
          'fee-item': title === '费用' ? [{ id: 3, nameCn: '清关费', nameEn: 'Fee' }] : []
        }[key] ?? []
      if (key !== 'option-kinds') reads.push(key)
      return route.fulfill({ json: { code: 0, data: { items, total: items.length } } })
    })
    await page.goto('/' + path)
    const button = (name) => page.getByRole('button', { name, exact: true })
    const add = button(title === '费用项目' ? /^新\s*增$/ : '新增' + title)
    await expect(add).toBeEnabled()
    await add.click()
    const dialog = page.getByRole('dialog')
    const save = dialog.getByRole('button', { name: /^保\s*存$/ })
    if (title === '费用') {
      await dialog.locator('.ant-select').last().click()
      await page.locator('.ant-select-item-option').filter({ hasText: '清关费' }).click()
      await dialog.getByLabel('缴费类型').fill('1')
    } else {
      await dialog.getByLabel('英文名').fill('Fee')
      await dialog.getByLabel('中文名').fill('费用名称')
      if (title === '附件') {
        await dialog.getByLabel('附件类型').fill('资料')
        await dialog.getByLabel('文件类型').fill('pdf')
        await dialog.getByLabel('收集/存入').fill('1')
      } else {
        await dialog.getByLabel('费用单位').click()
        await page.locator('.ant-select-item-option').filter({ hasText: 'Shipment' }).click()
        await save.click()
        await expect(dialog.getByText('请填写阿文名称')).toBeVisible()
        const arabic = dialog.getByLabel('阿文名称')
        await expect(arabic).toHaveAttribute('maxlength', '250')
        await arabic.fill('رسوم التخليص')
        await expect(dialog.getByLabel('保存后继续新增')).toBeChecked()
        await dialog.getByLabel('保存后继续新增').uncheck()
      }
    }
    const before = reads.length
    await save.click()
    await expect(dialog).toBeHidden()
    await page.getByRole('button', { name: /^编辑/ }).first().click()
    if (title === '费用项目') {
      const arabic = dialog.getByLabel('阿文名称')
      await expect(arabic).toHaveValue('رسوم التخليص')
      await expect(dialog.getByLabel('保存后继续新增')).not.toBeChecked()
      await dialog.getByLabel('排序').fill('7')
      await arabic.fill('رسوم النقل')
    }
    if (title !== '费用项目') {
      const more = dialog.getByRole('button', { name: /更多设置/ })
      await expect(dialog.locator('textarea')).toBeHidden()
      await more.click()
      await dialog.locator('textarea').fill('已修改备注')
      await more.click()
      await expect(dialog.locator('textarea')).toBeHidden()
    } else await dialog.locator('textarea').fill('已修改备注')
    await save.click()
    await expect(dialog).toBeHidden()
    if (title === '费用项目') {
      const sortText = page.viewportSize().width >= 768 ? '7' : '排序 7'
      await expect(page.locator(listRow(page)).getByText(sortText, { exact: true })).toBeVisible()
    }
    if (title === '费用项目') await expect(page.getByText('رسوم النقل')).toHaveCount(1)
    await expect(page.getByText('已修改备注')).toHaveCount(1)
    expect(reads).toHaveLength(before)
  })
}

test('通用列表新增修改不重复查询，筛选时静默核对当前页', async ({ page }) => {
  let reads = 0
  const delayed = Promise.withResolvers()
  let row = { id: 1, code: 'AAA', name: '原币种', symbol: 'A' }
  await page.route('**/base/api/base/currency**', async (route) => {
    const req = route.request()
    if (req.method() !== 'GET') {
      row = { id: 2, ...req.postDataJSON() }
      return route.fulfill({ json: { code: 0, data: 2 } })
    }
    reads++
    if (row.name === '筛选后修改') await delayed.promise
    return route.fulfill({ json: { code: 0, data: { items: [row], total: 1 } } })
  })
  await page.goto('/currencies')
  await expect(page.getByText('原币种')).toBeVisible()
  const initial = reads
  const dialog = page.getByRole('dialog')
  const save = () => dialog.getByRole('button', { name: /^保\s*存$/ }).click()
  await page.locator('[data-action="create"]').click()
  await dialog.getByLabel('代码').fill('BBB')
  await dialog.getByLabel('名称').fill('新增币种')
  await dialog.getByLabel('符号').fill('B')
  await save()
  await expect(page.getByText('新增币种')).toBeVisible()
  const edit = () => page.getByRole('button', { name: '编辑' }).first().click()
  await edit()
  await dialog.getByLabel('名称').fill('修改币种')
  await save()
  await expect(page.getByText('修改币种')).toBeVisible()
  expect(reads).toBe(initial)
  await page.getByLabel('关键字').fill('BBB')
  await page.locator('[data-action="query"]').click()
  await expect(page.getByText('原币种')).toHaveCount(0)
  await edit()
  await dialog.getByLabel('名称').fill('筛选后修改')
  const synced = page.waitForRequest((r) => r.method() === 'GET' && r.url().includes('keyword=BBB'))
  await save()
  await synced
  try {
    await expect(page.getByText('修改币种', { exact: true })).toBeVisible()
    await expect(page.getByText('正在加载中')).toBeHidden()
  } finally {
    delayed.resolve()
  }
  await expect(page.getByText('筛选后修改')).toBeVisible()
  await expect(page.getByLabel('关键字')).toHaveValue('BBB')
})

test('系统参数响应式列表，编辑和新增后局部更新', async ({ page }) => {
  let reads = 0
  const paramValue = 'abc123'.repeat(38)
  await page.route('**/bzss/api/basc/parameters**', (route) => {
    if (route.request().method() !== 'GET') return route.fulfill({ json: { code: 0, data: 2 } })
    reads++
    const items = [
      {
        id: 1,
        paramName: '测试参数',
        paramValue,
        paramType: '文本',
        isSysParam: true,
        sortIndex: 0
      }
    ]
    return route.fulfill({ json: { code: 0, data: { items, total: 1 } } })
  })
  await page.goto('/parameters')
  const mobile = page.viewportSize().width < 768
  const card = page
    .locator(mobile ? 'article' : 'tbody tr[data-row-key]')
    .filter({ hasText: '测试参数' })
  await expect(card.getByText(paramValue)).toBeVisible()
  if (!mobile) await expect(page.getByRole('columnheader', { name: '操作' })).toBeVisible()
  else
    expect(
      await card.evaluate(
        (el) =>
          el.scrollWidth <= el.clientWidth &&
          el.getBoundingClientRect().right <= el.ownerDocument.documentElement.clientWidth
      )
    ).toBe(true)
  if (!mobile) {
    const original = page.viewportSize()
    const input = page.getByLabel('关键字', { exact: true })
    await input.fill('未提交')
    await page.setViewportSize({ width: 767, height: 844 })
    await expect(page.getByRole('article').getByText(paramValue)).toBeVisible()
    await expect(page.getByRole('table')).toHaveCount(0)
    await page.setViewportSize(original)
    await expect(card).toBeVisible()
    await expect(page.getByRole('article')).toHaveCount(0)
    await expect(input).toHaveValue('未提交')
  }
  await card.getByRole('button', { name: /编辑参数/ }).click()
  const dialog = page.locator('.ant-drawer-content-wrapper')
  await expect(dialog.getByRole('heading', { name: '编辑参数' })).toBeVisible()
  await dialog.locator('textarea').fill('放弃修改')
  await dialog.getByRole('button', { name: /^取\s*消$/ }).click()
  await expect(dialog).toBeHidden()
  await card.getByRole('button', { name: /编辑参数/ }).click()
  await expect(dialog.locator('textarea')).toHaveValue('')
  await dialog.locator('textarea').fill('已更新')
  const save = dialog.getByRole('button', { name: /^保\s*存$/ })
  await save.click()
  await expect(dialog).toBeHidden()
  await expect(card.getByText('已更新')).toBeVisible()
  await page.getByRole('button', { name: /^新\s*增$/ }).click()
  await expect(dialog.getByRole('heading', { name: '新增参数' })).toBeVisible()
  await dialog.getByLabel('名称').fill('新增测试参数')
  await save.click()
  await expect(dialog).toBeHidden()
  await expect(page.getByText('新增测试参数', { exact: true })).toBeVisible()
  expect(reads).toBe(1)
})

test('基础资料响应式列表适配深色主题，支持抽屉新增和编辑', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  const records = {
    currency: { id: 1, name: '人民币', code: 'CNY', symbol: '¥' },
    country: {
      id: 8,
      cnName: '中国',
      enName: 'China',
      code2: 'CN',
      code3: 'CHN',
      currency: 'CNY',
      timeZone: 0
    },
    city: { id: 2, countryId: 8, nameLc: '广州', nameEn: 'Guangzhou' },
    company: {
      id: 3,
      cnName: '示例公司',
      enName: 'Example',
      countryId: 8,
      cityName: '广州',
      statusI: 1,
      statusS: '正常',
      crNumber: '123',
      legalMan: '李',
      regDate: '2020-01-02T00:00:00',
      address: '测试路',
      phone: '123',
      email: 'a'.repeat(65) + '@example.com'
    }
  }
  await page.route('**/base/api/base/**', (route) => {
    const req = route.request()
    if (req.method() !== 'GET') return route.fulfill({ json: { code: 0, data: 1 } })
    const key = new URL(req.url()).pathname.split('/').at(-1)
    return route.fulfill({ json: { code: 0, data: { items: [records[key]], total: 1 } } })
  })
  for (const [path, name] of [
    ['currencies', '人民币'],
    ['companies', '示例公司'],
    ['countries', '中国'],
    ['cities', '广州']
  ]) {
    await page.goto('/' + path)
    const mobile = page.viewportSize().width < 768
    const card = page.locator(mobile ? 'article' : 'tbody tr[data-row-key]')
    await expect(card.getByText(name, { exact: true })).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await expect(page.getByLabel('关键字').locator('xpath=ancestor::form/..')).toHaveCSS(
      'background-image',
      /linear-gradient\(115deg/
    )
    const field = await page.locator('form .ant-input-affix-wrapper').boundingBox()
    const search = await page.locator('[data-action="query"]').boundingBox()
    const add = await page.locator('[data-action="create"]').boundingBox()
    expect(search.x - field.x - field.width).toBeCloseTo(8, 0)
    expect(add.x - search.x - search.width).toBeCloseTo(8, 0)
    expect(field.y).toBeCloseTo(add.y, 0)
    if (!mobile && path === 'currencies') {
      const headers = page.getByRole('columnheader')
      await expect(headers.first()).toHaveCSS('border-top-left-radius', '0px')
      await expect(headers.last()).toHaveCSS('border-top-right-radius', '0px')
    }
    if (mobile && path === 'currencies') {
      await expect(card.getByText('符号', { exact: true })).toBeHidden()
      await expect(card.locator('strong + bdi')).toHaveText('¥')
      const code = await card.getByText('CNY', { exact: true }).boundingBox()
      const title = await card.locator('strong').boundingBox()
      const symbol = await card.locator('bdi').boundingBox()
      const edit = await card.getByRole('button', { name: /^编辑/ }).boundingBox()
      const remove = await card.getByRole('button', { name: /^删除/ }).boundingBox()
      expect(code.x + code.width).toBeLessThan(title.x)
      expect(symbol.x + symbol.width).toBeLessThan(edit.x)
      expect(edit.x + edit.width).toBeLessThan(remove.x)
      for (const box of [code, symbol, edit, remove]) {
        expect(Math.abs(box.y + box.height / 2 - title.y - title.height / 2)).toBeLessThan(4)
      }
      await expect(card.locator('dl')).toHaveCount(0)
    }
    if (path === 'countries') await expect(card.getByText('0', { exact: true })).toBeVisible()
    if (path === 'cities' || path === 'companies')
      await expect(card.getByText(/中国 China/)).toBeVisible()
    if (!mobile) await expect(page.getByRole('columnheader', { name: '操作' })).toBeVisible()
    else
      expect(
        await card.evaluate(
          (el) =>
            el.scrollWidth <= el.clientWidth &&
            el.getBoundingClientRect().right <= el.ownerDocument.documentElement.clientWidth
        )
      ).toBe(true)
    const drawer = page.locator('.ant-drawer-content-wrapper')
    await page.locator('[data-action="create"]').click()
    await expect(drawer.getByRole('heading', { name: /新增/ })).toBeVisible()
    await drawer.getByRole('button', { name: /取\s*消/ }).click()
    await expect(drawer).toBeHidden()
    await card.getByRole('button', { name: /^编辑/ }).click()
    await drawer.locator('textarea').fill('更新备注')
    await drawer.getByRole('button', { name: /保\s*存/ }).click()
    await expect(drawer).toBeHidden()
    await expect(card.getByText('更新备注')).toBeVisible()
  }
})

test('费用单位页签独立维护，切换后可选新单位并按编号保存', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  const units = [
    { id: 10, nameCn: '停用单位', sortIndex: 5, nameEn: 'Old', nameAr: 'قديم', isActived: false }
  ]
  const writes = []
  await page.route('**/bzss/api/**', (route) => {
    const req = route.request()
    const url = new URL(req.url())
    const unit = url.pathname.includes('/fee-unit')
    if (req.method() !== 'GET') {
      const body = req.postDataJSON()
      if (unit) units.splice(1, 1, { ...body, id: 11 })
      else writes.push(body)
      return route.fulfill({ json: { code: 0, data: unit ? 11 : 18 } })
    }
    const items = unit ? units : []
    return route.fulfill({ json: { code: 0, data: { items, total: items.length } } })
  })
  await page.goto('/fee-items')
  const tab = (name) => page.getByRole('tab', { name, exact: true })
  const panel = page.getByRole('tabpanel')
  // 按可见区域检查，避免 aria-hidden 掩盖实际仍显示的面板。
  const mobile = page.viewportSize().width < 768
  const checkVisiblePanel = async () => {
    const alignment = await page.getByRole('tab', { selected: true }).evaluate((label) => {
      const line = label.ownerDocument.defaultView.getComputedStyle(label, '::after')
      const box = label.getBoundingClientRect()
      const range = label.ownerDocument.createRange()
      range.selectNodeContents(label)
      const text = range.getBoundingClientRect()
      return {
        offset:
          box.x + parseFloat(line.left) + parseFloat(line.width) / 2 - (text.x + text.width / 2),
        bottom: label.closest('[role=tablist]').getBoundingClientRect().bottom - box.bottom,
        height: line.height
      }
    })
    expect(Math.abs(alignment.offset)).toBeLessThan(1)
    expect(Math.abs(alignment.bottom)).toBeLessThan(1)
    expect(alignment.height).toBe('3px')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await expect(panel.getByLabel('关键字').locator('xpath=ancestor::form/..')).toHaveCSS(
      'background-image',
      /linear-gradient\(115deg/
    )
    await expect(panel.locator('table')).toHaveCount(mobile ? 0 : 1)
    await expect(page.locator('[role="tabpanel"]:visible')).toHaveCount(1)
    await expect(page.locator('[data-action="query"]:visible')).toHaveCount(1)
  }
  await expect(tab('费用项目')).toHaveAttribute('aria-selected', 'true')
  const nav = page.getByRole('tablist')
  const divider = await nav.locator('.ant-tabs-nav-list').evaluate((el) => {
    const style = el.ownerDocument.defaultView.getComputedStyle(el, '::after')
    return [
      style.width,
      style.height,
      style.pointerEvents,
      Number.parseFloat(style.left) / el.clientWidth
    ]
  })
  expect(divider).toEqual(['1px', '18px', 'none', 0.5])
  const bounds = await nav.boundingBox()
  const tabs = await nav.locator('.ant-tabs-tab').all()
  expect(tabs).toHaveLength(2)
  for (const [index, item] of tabs.entries()) {
    const box = await item.boundingBox()
    expect(Math.abs(box.width - bounds.width / 2)).toBeLessThan(1)
    expect(Math.abs(box.x - bounds.x - (index * bounds.width) / 2)).toBeLessThan(1)
  }
  await panel.getByLabel('关键字').fill('待查询')
  await tab('费用单位').click()
  await checkVisiblePanel()
  await expect(panel.getByLabel('关键字')).toHaveValue('')
  const add = panel.locator('[data-action="create"]')
  const modal = page.locator('.ant-drawer-content-wrapper')
  const save = modal.getByRole('button', { name: /^保\s*存$/ })
  await add.click()
  const sort = modal.getByLabel('排序')
  await expect(sort).toHaveValue('0')
  await sort.fill('10')
  await modal.getByLabel('保存后继续新增').uncheck()
  await modal.getByLabel('英文名').fill('Box')
  await modal.getByLabel('中文名').fill('箱')
  await modal.getByLabel('阿文名称').fill('صندوق')
  await save.click()
  await expect(panel.getByText(mobile ? '箱 / Box / صندوق' : '箱', { exact: true })).toBeVisible()
  await panel
    .locator(listRow(page))
    .filter({ hasText: 'Box' })
    .getByRole('button', { name: /^编辑/ })
    .click()
  await expect(modal.getByLabel('保存后继续新增')).not.toBeChecked()
  await expect(sort).toHaveValue('10')
  await sort.fill('2')
  await modal.getByLabel('中文名').fill('整箱')
  await save.click()
  await expect(
    panel
      .locator(listRow(page))
      .first()
      .getByText(mobile ? '排序 2' : '2', { exact: true })
  ).toBeVisible()
  expect(units[1].sortIndex).toBe(2)
  await expect(
    panel.getByText(mobile ? '整箱 / Box / صندوق' : '整箱', { exact: true })
  ).toBeVisible()
  await tab('费用项目').click()
  await checkVisiblePanel()
  await expect(panel.getByLabel('关键字')).toHaveValue('待查询')
  await add.click()
  await expect(sort).toHaveValue('0')
  await sort.fill('8')
  await modal.getByLabel('保存后继续新增').uncheck()
  await modal.getByLabel('英文名').fill('Freight')
  await modal.getByLabel('中文名').fill('运费')
  await modal.getByLabel('阿文名称').fill('رسوم')
  await modal.getByLabel('费用单位').click()
  const options = page.locator('.ant-select-item-option')
  await expect(options.filter({ hasText: '停用单位' })).toHaveCount(0)
  const unitField = modal.getByLabel('费用单位')
  await unitField.fill('未匹配单位')
  await expect(page.getByText('暂无可用费用单位')).toBeVisible()
  await expect(page.getByRole('button', { name: /新增费用单位/ })).toHaveCount(0)
  await unitField.fill('Box')
  await options.filter({ hasText: '整箱' }).click()
  await save.click()
  await expect(modal).toBeHidden()
  expect(writes[0].feeUnitId).toBe(11)
  expect(writes[0].sortIndex).toBe(8)
  await expect(panel.getByText(mobile ? '排序 8' : '8', { exact: true })).toBeVisible()
  expect(writes[0]).not.toHaveProperty('itemUnit')
  const card = panel.locator(listRow(page))
  await expect(card.getByText(/整箱/)).toBeVisible()
  await expect(card.getByText('已启用')).toBeVisible()
  if (mobile)
    expect(
      await card.evaluate(
        (el) =>
          el.scrollWidth <= el.clientWidth &&
          el.getBoundingClientRect().right <= el.ownerDocument.documentElement.clientWidth
      )
    ).toBe(true)
})

test('系统参数空列表可直接新增，查询无结果不提示添加第一条', async ({ page }) => {
  await page.route('**/bzss/api/basc/parameters**', (route) =>
    route.fulfill({ json: { code: 0, data: { items: [], total: 0 } } })
  )
  await page.goto('/parameters')
  const start = page.getByRole('button', { name: '添加第一条系统参数' })
  await expect(page.getByRole('heading', { name: '暂无系统参数' })).toBeVisible()
  await start.click()
  await expect(page.getByRole('heading', { name: '新增参数' })).toBeVisible()
  await page.getByRole('button', { name: /^取\s*消$/ }).click()
  await page.getByLabel('关键字').fill('test')
  await page.locator('[data-action="query"]').click()
  await expect(page.getByText('暂无数据')).toBeVisible()
  await expect(start).toBeHidden()
  await page.getByRole('button', { name: /^重\s*置$/ }).click()
  await expect(start).toBeVisible()
})

test('费用项目和费用单位空列表可直接新增', async ({ page }) => {
  await page.route('**/bzss/api/**', (route) =>
    route.fulfill({ json: { code: 0, data: { items: [], total: 0 } } })
  )
  await page.goto('/fee-items')
  for (const title of ['费用项目', '费用单位']) {
    await page.getByRole('tab', { name: title }).click()
    const panel = page.getByRole('tabpanel')
    const first = panel.getByRole('button', { name: '添加第一条' + title })
    const field = await panel.locator('.ant-input-affix-wrapper').boundingBox()
    const search = await panel.locator('[data-action="query"]').boundingBox()
    const add = await panel.locator('[data-action="create"]').boundingBox()
    expect(search.x - field.x - field.width).toBeCloseTo(8, 0)
    expect(add.x - search.x - search.width).toBeCloseTo(8, 0)
    expect(field.y).toBeCloseTo(add.y, 0)
    await expect(first).toBeInViewport({ ratio: 0.99 })
    await first.click()
    const dialog = page.getByRole('dialog', { name: '新增' + title })
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: /^取\s*消$/ }).click()
    await expect(dialog).toBeHidden()
    await panel.getByLabel('关键字').fill('无匹配')
    await panel.locator('[data-action="query"]').click()
    await expect(panel.getByText('暂无数据')).toBeVisible()
    await expect(first).toBeHidden()
    await panel.locator('.ant-input-clear-icon').click()
    await expect(first).toBeVisible()
  }
})

for (const [label, path] of [
  ['附件', 'attns'],
  ['费用', 'costs']
]) {
  test(label + '页深色模式联动页签、列表查询及空分类', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.route('**/bzss/api/**', (route) => {
      const url = new URL(route.request().url())
      const id = Number(url.searchParams.get('servItemId'))
      const items =
        {
          'serv1-kind': ['海运', '空运', '陆运'].map((nameCn, index) => ({
            nameCn,
            id: index + 1,
            code: String(index)
          })),
          'serv4-item': ['清关', '派送', '空运服务'].map((nameCn, index) => ({
            nameCn,
            id: index + 10,
            code: String(index),
            servKindId: index === 2 ? 2 : 1
          })),
          'serv4-item-cost-view': url.searchParams.has('keyword')
            ? []
            : [
                {
                  id: 1,
                  servItemId: id,
                  feeItemNameCn: '费用' + id,
                  payType: 1,
                  sortIndex: 0,
                  isNecessary: id === 10
                }
              ],
          'serv4-item-attn': url.searchParams.has('keyword')
            ? []
            : [
                {
                  id: 1,
                  servItemId: id,
                  fileNameCn: '资料' + id,
                  fileNameEn: 'Document'.repeat(8),
                  fileType: 'PDF',
                  sortIndex: 0,
                  attnType: '文件',
                  neAudit: true,
                  neExtract: false,
                  dirtType: 1
                }
              ]
        }[url.pathname.split('/').at(-1)] ?? []
      return route.fulfill({ json: { code: 0, data: { items, total: items.length } } })
    })
    await page.goto('/serv4-item-' + path)
    const tab = (name) => page.getByRole('tab', { name, exact: true })
    const card = page.locator(listRow(page))
    const prefix = label === '费用' ? '费用' : '资料'
    await expect(card.getByText(prefix + '10', { exact: true })).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    if (page.viewportSize().width < 768)
      expect(await card.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
    if (label === '费用') await expect(card.getByText('必缴', { exact: true })).toBeVisible()
    await tab('派送').click()
    if (label === '费用') await expect(card.getByText('非必缴')).toBeVisible()
    await expect(card.getByText(prefix + '11', { exact: true })).toBeVisible()
    await page.getByLabel(label + '关键字').fill('无匹配')
    await page.getByRole('button', { name: '查询' + label }).click()
    await expect(page.getByText('未找到匹配的' + label)).toBeVisible()
    await page.locator('.ant-input-clear-icon').click()
    await expect(card.getByText(prefix + '11', { exact: true })).toBeVisible()
    await tab('空运').click()
    await expect(tab('派送')).toHaveCount(0)
    await expect(card.getByText(prefix + '12', { exact: true })).toBeVisible()
    await tab('陆运').click()
    await expect(page.getByText('当前业务类型暂无基础服务')).toBeVisible()
    await expect(card).toHaveCount(0)
  })
}

test('费用单位连续新增默认勾选，失败保留，成功重置，取消勾选后关闭', async ({ page }) => {
  const rows = []
  let fail = true
  await page.route('**/bzss/api/**', (route) => {
    const req = route.request()
    if (req.method() === 'POST') {
      if (fail) {
        fail = false
        return route.fulfill({ json: { code: 400, message: '单位保存失败' } })
      }
      const id = rows.length + 1
      rows.push({ ...req.postDataJSON(), id })
      return route.fulfill({ json: { code: 0, data: id } })
    }
    return route.fulfill({ json: { code: 0, data: { items: rows, total: rows.length } } })
  })
  await page.goto('/fee-items')
  await page.getByRole('tab', { name: '费用单位' }).click()
  await page.getByRole('button', { name: '添加第一条费用单位' }).click()
  const drawer = page.getByRole('dialog', { name: '新增费用单位' })
  const check = drawer.getByLabel('保存后继续新增')
  const save = drawer.getByRole('button', { name: /^保\s*存$/ })
  const name = drawer.getByLabel('英文名')
  const fill = async (value) => {
    await name.fill(value)
    await drawer.getByLabel('中文名').fill(value)
    await drawer.getByLabel('阿文名称').fill(value)
  }
  await expect(check).toBeChecked()
  const box = check.locator('..')
  await expect(box).toHaveCSS('border-radius', '0px')
  await fill('Box')
  await drawer.getByLabel('排序').fill('9')
  await save.click()
  await expect(drawer.getByText('单位保存失败')).toBeVisible()
  await expect(name).toHaveValue('Box')
  await save.click()
  await expect(name).toHaveValue('')
  await expect(name).toBeFocused()
  await expect(drawer.getByLabel('排序')).toHaveValue('0')
  await expect(check).toBeChecked()
  await fill('Bag')
  await check.uncheck()
  await expect(box).toHaveCSS('border-radius', '0px')
  await save.click()
  await expect(drawer).toBeHidden()
  await expect(page.locator(listRow(page))).toHaveCount(2)
  expect(rows.map((row) => row.nameEn)).toEqual(['Box', 'Bag'])
  await page.getByRole('tabpanel').locator('[data-action="create"]').click()
  await expect(check).toBeChecked()
})

test('公共列表按列生成客户卡片并保留编辑和删除入口', async ({ page }) => {
  const customer = { id: 1, code: 'C001', nameCn: '测试客户', address: 'A'.repeat(160) }
  let deleted = false
  await page.route('**/base/api/base/country**', (route) =>
    route.fulfill({ json: { code: 0, data: { items: [], total: 0 } } })
  )
  await page.route('**/bzss/api/base/customer**', (route) => {
    if (route.request().method() === 'DELETE') {
      deleted = true
      return route.fulfill({ json: { code: 0 } })
    }
    const items = deleted ? [] : [customer]
    return route.fulfill({ json: { code: 0, data: { items, total: items.length } } })
  })
  await page.goto('/customers')
  const row = page.locator(listRow(page))
  await expect(row.getByText(customer.nameCn, { exact: true })).toBeVisible()
  if (page.viewportSize().width < 768) {
    await expect(row.locator('strong')).toHaveText(customer.code)
    expect(await row.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  } else {
    const header = page.getByRole('columnheader').first()
    const id = row.getByRole('cell').first()
    await expect(header).toHaveText('ID')
    await expect(id).toHaveText(String(customer.id))
    const left = (await id.boundingBox()).x
    const content = page.locator('.ant-table-content')
    await content.evaluate((el) => (el.scrollLeft = 300))
    await expect.poll(() => content.evaluate((el) => el.scrollLeft)).toBeGreaterThan(100)
    expect((await id.boundingBox()).x).toBeCloseTo(left, 0)
    expect((await header.boundingBox()).x).toBeCloseTo(left, 0)
  }
  await row.getByRole('button', { name: '编辑' }).click()
  const dialog = page.getByRole('dialog', { name: '编辑客户信息' })
  await expect(dialog).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await row.getByRole('button', { name: '删除' }).click()
  await page.locator('.ant-popconfirm .ant-btn-primary').click()
  await expect(page.getByText('暂无数据')).toBeVisible()
  expect(deleted).toBe(true)
})

test('供应商类别与关键字组合查询和重置', async ({ page }) => {
  const queries = []
  await page.route('**/base/api/base/countr**', (route) =>
    route.fulfill({ json: { code: 0, data: { items: [], total: 0 } } })
  )
  await page.route('**/bzss/api/**', (route) => {
    const url = new URL(route.request().url())
    const key = url.pathname.split('/').at(-1)
    if (key === 'supplier') queries.push(Object.fromEntries(url.searchParams))
    const items =
      {
        'option-kinds': [{ id: 1, kindCode: 'SuppType', names: { zh: '供应商类别' } }],
        'option-items': [{ id: 2, itemCode: 'TRUCK', nameCn: '运输公司' }]
      }[key] ?? []
    return route.fulfill({ json: { code: 0, data: { items, total: items.length } } })
  })
  await page.goto('/suppliers')
  const form = page.locator('form[data-suppliers]')
  const select = form.getByRole('combobox', { name: '供应商类别' })
  await select.click()
  await page.locator('.ant-select-item-option').filter({ hasText: '运输公司' }).click()
  await form.getByLabel('关键字').fill('华南')
  await form.getByRole('button', { name: /查\s*询/ }).click()
  await expect
    .poll(() => queries.at(-1))
    .toMatchObject({ suppType: 'TRUCK', keyword: '华南', page: '1' })
  expect(await form.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  await form.getByRole('button', { name: /重\s*置/ }).click()
  await expect.poll(() => queries.at(-1)).toEqual({ page: '1', size: '20' })
  await expect(form.getByLabel('关键字')).toHaveValue('')
  await expect(form.getByText('运输公司')).toHaveCount(0)
})

test('供应商排序新增、编辑和清空后局部重排', async ({ page }) => {
  const writes = []
  let reads = 0
  const respond = (route, items) =>
    route.fulfill({ json: { code: 0, data: { items, total: items.length } } })
  await page.route('**/base/api/base/countr**', (route) =>
    respond(route, [{ id: 1, cnName: '中国', enName: 'China', code2: 'CN', code3: 'CHN' }])
  )
  await page.route('**/bzss/api/**', (route) => {
    const request = route.request()
    const key = new URL(request.url()).pathname.split('/').at(-1)
    if (request.method() !== 'GET') {
      writes.push(request.postDataJSON().sortIndex)
      return route.fulfill({ json: { code: 0, data: 3 } })
    }
    if (key === 'supplier') reads++
    return respond(
      route,
      {
        'option-kinds': [{ id: 1, kindCode: 'SuppType', names: { zh: '供应商类别' } }],
        'option-items': [{ id: 2, itemCode: 'TRUCK', nameCn: '运输公司' }],
        supplier: [{ id: 1, code: 'SUP-A', sortIndex: 5 }]
      }[key] ?? []
    )
  })
  await page.goto('/suppliers')
  const rows = page.locator(listRow(page))
  await expect(rows.first()).toContainText('SUP-A')
  const initial = reads
  await page.getByRole('button', { name: /新\s*增/ }).click()
  const dialog = page.getByRole('dialog')
  for (const label of ['编码', '英文名', '中文名', '本地名'])
    await dialog.getByRole('textbox', { name: label }).fill('SUP-B')
  for (const [i, name] of ['中国', '运输公司'].entries()) {
    await dialog.locator('.ant-select').nth(i).click()
    await page.locator('.ant-select-item-option').filter({ hasText: name }).click()
  }
  const sort = dialog.getByRole('spinbutton', { name: /排序/ })
  const save = dialog.locator('.ant-modal-footer .ant-btn-primary')
  await sort.fill('2')
  await dialog.getByLabel('保存后继续新增').check()
  await save.click()
  await expect(dialog.getByRole('textbox', { name: '编码' })).toHaveValue('')
  await expect(dialog.getByLabel('保存后继续新增')).toBeChecked()
  await dialog.getByRole('button', { name: /取\s*消/ }).click()
  await expect(dialog).toBeHidden()
  await expect(rows.first()).toContainText('SUP-B')
  for (const [before, after] of [
    ['2', '8'],
    ['8', '']
  ]) {
    await rows.filter({ hasText: 'SUP-B' }).getByRole('button', { name: /编辑/ }).click()
    await expect(sort).toHaveValue(before)
    await sort.fill(after)
    await save.click()
    await expect(dialog).toBeHidden()
    await expect(rows.first()).toContainText(after ? 'SUP-A' : 'SUP-B')
  }
  expect(writes).toEqual([2, 8, null])
  expect(reads).toBe(initial)
})

test('费用项目编辑后继续新增，重置字段并切换为创建请求', async ({ page }) => {
  const writes = []
  await page.route('**/bzss/api/**', (route) => {
    const req = route.request()
    if (req.method() !== 'GET') {
      writes.push([req.method(), req.postDataJSON().nameEn])
      return route.fulfill({ json: { code: 0, data: 23 } })
    }
    const items =
      {
        'fee-unit': [{ id: 9, nameCn: '票', nameEn: 'Shipment', nameAr: '票', isActived: true }],
        'fee-item': [
          {
            id: 22,
            nameCn: '运费',
            nameEn: 'Freight',
            nameAr: 'رسوم',
            feeUnitId: 9,
            sortIndex: 7,
            isActived: true,
            remark: '已有备注'
          }
        ]
      }[new URL(req.url()).pathname.split('/').at(-1)] ?? []
    return route.fulfill({ json: { code: 0, data: { items, total: items.length } } })
  })
  await page.goto('/fee-items')
  await page.getByRole('button', { name: /^编辑/ }).first().click()
  const drawer = page.getByRole('dialog')
  const check = drawer.getByLabel('保存后继续新增')
  const save = drawer.getByRole('button', { name: /^保\s*存$/ })
  const field = drawer.getByLabel('英文名')
  await expect(check).not.toBeChecked()
  await check.check()
  await field.fill('Freight updated')
  await save.click()
  await expect(drawer).toHaveAccessibleName('新增费用项目')
  await expect(field).toHaveValue('')
  await expect(field).toBeFocused()
  await expect(drawer.locator('textarea')).toHaveValue('')
  await expect(drawer.getByText('请选择费用单位')).toBeVisible()
  await expect(drawer.getByLabel('排序')).toHaveValue('0')
  await expect(check).toBeChecked()
  await field.fill('Delivery')
  await drawer.getByLabel('中文名').fill('派送')
  await drawer.getByLabel('阿文名称').fill('رسوم')
  await drawer.getByLabel('费用单位').click()
  await page.locator('.ant-select-item-option').filter({ hasText: 'Shipment' }).click()
  await save.click()
  await expect(field).toHaveValue('')
  await expect(check).toBeChecked()
  expect(writes).toEqual([
    ['PUT', 'Freight updated'],
    ['POST', 'Delivery']
  ])
})
