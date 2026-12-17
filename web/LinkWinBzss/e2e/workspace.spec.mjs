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

function serviceEditor(page, name) {
  return page.getByRole(page.viewportSize().width >= 768 ? 'dialog' : 'region', {
    name,
    exact: true
  })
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
  await expect(page.getByRole('article').getByText('serv3-name-1')).toBeVisible()
  const help = page.getByRole('button', { name: '配置说明' })
  const picker = page.getByRole('tab', { name: '海运' })
  const top = await picker.boundingBox()
  const link = await help.boundingBox()
  expect(Math.abs(link.y + link.height / 2 - top.y - top.height / 2)).toBeLessThan(2)
  const cards = page.getByRole('article')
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
  await switchCatalog('业务子类型')
  await expect(page.getByRole('article').getByText('serv2-type-1')).toBeVisible()
  await checkGuide('业务子类型', '如何新增业务子类型')
  await expect(picker).toHaveAttribute('aria-selected', 'true')
  const road = page.getByRole('tab', { name: '陆运' })
  await road.click()
  await expect(road).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByText('serv2-type-2')).toBeVisible()
  await switchCatalog('基础服务')
  await expect(page.getByRole('article').getByText('serv4-item-2')).toBeVisible()
  await checkGuide('基础服务', '如何添加并复用基础服务')
  await page.getByRole('button', { name: '新增基础服务' }).click()
  await expect(serviceEditor(page, '新增基础服务').getByText(/陆运/)).toBeVisible()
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
  await page.getByRole('button', { name: '新增组成' }).click()
  const editor = serviceEditor(page, '新增产品服务组成')
  const submit = editor.getByRole('button', { name: /添\s*加/ })
  await expect(submit).toBeDisabled()
  await expect(editor.getByRole('checkbox')).toHaveCount(2)
  await editor.getByText('清关（CC）').click()
  await editor.getByText('派送（DL）').click()
  await submit.click()
  await expect(editor.getByText('模拟保存失败')).toBeVisible()
  await expect(editor.getByRole('checkbox', { checked: true })).toHaveCount(2)
  await submit.click()
  await expect(editor).toBeHidden()
  await expect(page.getByText('头程', { exact: true })).toBeVisible()
  await expect(page.getByText('清关', { exact: true })).toBeVisible()
  await expect(page.getByText('派送', { exact: true })).toBeVisible()
  expect(requests).toEqual([
    [9, 10],
    [9, 10]
  ])
  await expect(page.getByRole('button', { name: '新增组成' })).toBeDisabled()
  await page.getByRole('button', { name: '编辑产品服务组成 清关' }).click()
  await expect(serviceEditor(page, '编辑产品服务组成').getByRole('spinbutton')).toHaveValue('5')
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
    const row = { id: 7, bjName: title, bjCode: 'T7', servKindId: 1, isActived: true, statusi: 1 }
    await page.route('**/{bzss,base}/api/**', (route) => {
      const path = new URL(route.request().url()).pathname
      if (path.includes('/auth/')) return route.fallback()
      const search = path.endsWith('/search')
      const info = path.endsWith('/' + infoPath + '/7')
      if (search || info || path.endsWith('/' + itemPath)) reads.push(path)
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
    await back.click()
    await expect(draft).toHaveValue('筛选草稿')
    await edit.click()
    const add = page.getByRole('button', { name: '新增报价明细' })
    await expect(add).toBeEnabled()
    const loaded = reads.length
    await add.click()
    await page.getByRole('button', { name: quote ? '返回报价单' : '返回模板' }).click()
    await expect(add).toBeEnabled()
    await back.click()
    await expect(draft).toHaveValue('筛选草稿')
    await expect(edit).toBeVisible()
    expect(reads.filter((p) => p.endsWith('/search'))).toHaveLength(initial)
    expect(reads).toHaveLength(loaded)
  })
  test(title + '独立编辑页取消、刷新和保存', async ({ page }) => {
    const path = '/' + routePath + '/7'
    const record = {
      id: 7,
      bjCode: 'T7',
      bjName: title,
      servKindId: 1,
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
          Object.assign(record, body)
        }
        return ok(record)
      }
      return ok({ items: [], total: 0 })
    })
    await page.goto(path)
    const edit = page.getByRole('button', { name: '编辑资料' })
    await expect(edit).toBeEnabled()
    const initialReads = reads.length
    expect(initialReads).toBeGreaterThanOrEqual(2)
    await edit.click()
    await expect(page).toHaveURL(path + '/edit')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    const name = page.getByLabel(quote ? '报价名称' : '模板名称')
    await name.fill('直接返回')
    await page.getByRole('button', { name: quote ? '返回报价单' : '返回模板' }).click()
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
    const save = page.getByRole('button', { name: '保存修改' })
    await expect(save).toBeInViewport()
    expect(
      await page.locator('main').evaluate((el) => el.scrollWidth - el.clientWidth)
    ).toBeLessThanOrEqual(1)
    await name.fill('已修改')
    await save.click()
    await expect(page).toHaveURL(path)
    await expect(page.getByRole('heading', { name: '已修改' })).toBeVisible()
    expect(writes).toMatchObject([{ bjName: '已修改', bjCode: 'T7', servKindId: 1 }])
    await edit.click()
    await expect(name).toHaveValue('已修改')
    expect(reads).toHaveLength(afterReload)
  })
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

test('服务新增和编辑适配抽屉和手机页面，支持返回、刷新和保存', async ({ page }) => {
  const desktop = page.viewportSize().width >= 768
  const writes = []
  await page.route('**/bzss/api/base/serv**', (route) => {
    const req = route.request()
    if (req.method() !== 'GET') {
      writes.push([req.method(), req.postDataJSON()])
      return route.fulfill({ json: { code: 0, data: 9 } })
    }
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
  const editor = serviceEditor(page, '新增产品服务')
  await expect(editor).toBeVisible()
  if (desktop) {
    await expect(editor).toHaveCSS('width', '520px')
    await expect(page.getByRole('article')).toBeVisible()
    await page.mouse.click(100, 180)
    await expect(editor).toBeVisible()
  } else {
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.getByRole('article')).toHaveCount(0)
  }
  await expect(save).toBeInViewport({ ratio: 1 })
  await save.click()
  await expect(page.getByText('请填写编码')).toBeVisible()
  await page.getByPlaceholder('请输入编码').fill('EXP')
  await page.getByPlaceholder('请输入中文名').fill('快运')
  await page.getByPlaceholder('请输入英文名').fill('Express')
  await save.click()
  await button('编辑产品服务 清派').click()
  await page.reload()
  await expect(serviceEditor(page, '编辑产品服务').getByPlaceholder('请输入编码')).toHaveValue('CD')
  await page.getByPlaceholder('请输入中文名').fill('清关派送')
  await save.click()
  await expect(heading('编辑产品服务')).toBeHidden()
  await expect(button('新增产品服务')).toBeVisible()
  expect(writes).toEqual([
    ['POST', expect.objectContaining({ servKindId: 1, code: 'EXP' })],
    ['PUT', expect.objectContaining({ nameCn: '清关派送' })]
  ])
  for (const title of ['基础服务', '业务子类型']) {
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
  await expect(serviceEditor(page, '新增业务类型')).toBeVisible()
})
