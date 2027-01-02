import { test, expect } from '@playwright/test'

const languages = ['zh', 'en', 'ar'].map((langCode, i) => ({
  langCode,
  language: i + 1,
  langName: ['中文', 'English', 'العربية'][i],
  isDefault: i === 0,
  isFromRtl: i === 2
}))
const names = { zh: '吉达至利雅得', en: 'Jeddah to Riyadh', ar: 'من جدة إلى الرياض' }
const delivery = {
  podPortNames: { zh: '吉达港', en: 'Jeddah Port', ar: 'ميناء جدة' },
  podPortCode: 'SAJED',
  id: 7,
  nameLtId: 77,
  code: 'JED-RUH',
  names,
  displayName: names.zh,
  podPortId: 42,
  destCityId: 3,
  destCityNames: { zh: '利雅得', en: 'Riyadh', ar: 'الرياض' },
  sortIndex: 0,
  isActived: true,
  countryId: 1
}
async function setup(page, language = 'zh') {
  const data = (route, data) => route.fulfill({ json: { code: 0, data } })
  const list = (route, items) => data(route, { items, total: items.length })
  await page.route('**/base/api/auth/**', (route) => {
    const key = new URL(route.request().url()).pathname.split('/').at(-1)
    const menus = [
      {
        id: 24,
        menuCode: 'bzss.base',
        menuName: '基础资料',
        names: { zh: '基础资料', en: 'Master data', ar: 'البيانات الأساسية' },
        menuUrl: '',
        children: [
          {
            id: 121,
            menuCode: 'bzss.dlv-routes',
            menuName: '派送路线',
            names: { zh: '派送路线', en: 'Delivery routes', ar: 'مسارات التوصيل' },
            menuUrl: '/base/dlv-route',
            children: []
          }
        ]
      }
    ]
    const responses = { menus, languages, 'language-resources': {} }
    return data(
      route,
      responses[key] ?? {
        userName: 'test',
        nickName: 'demo',
        token: 'mock',
        expiresIn: 3600,
        ...languages.find((x) => x.langCode === language)
      }
    )
  })
  await page.route('**/base/api/basc/country?*', (route) =>
    list(route, [
      {
        id: 1,
        code2: 'SA',
        code3: 'SAU',
        names: { zh: '沙特', en: 'Saudi Arabia', ar: 'السعودية' }
      },
      { id: 2, code2: 'CN', code3: 'CHN', names: { zh: '中国', en: 'China', ar: 'الصين' } }
    ])
  )
  await page.route('**/base/api/basc/city?*', (route) => {
    const country = new URL(route.request().url()).searchParams.get('countryId')
    return list(
      route,
      country === '1'
        ? [{ id: 3, countryId: 1, names: delivery.destCityNames }]
        : [{ id: 4, countryId: 2, names: { zh: '上海' } }]
    )
  })
  let rows = language === 'zh' ? [] : [delivery]
  const queries = []
  const writes = []
  let reject = true
  await page.route('**/bzss/api/base/dlv-route**', (route) => {
    const req = route.request()
    const url = new URL(req.url())
    if (url.pathname.endsWith('/ports')) {
      return data(
        route,
        url.searchParams.get('countryId') === '1'
          ? [
              {
                id: 42,
                code: delivery.podPortCode,
                names: delivery.podPortNames,
                displayName: delivery.podPortNames.zh
              }
            ]
          : []
      )
    }
    if (req.method() === 'GET') {
      queries.push(new URL(req.url()).searchParams)
      return list(route, rows)
    }
    if (req.method() === 'DELETE') {
      rows = []
      return data(route, null)
    }
    if (reject) {
      reject = false
      return route.fulfill({ json: { code: 400, message: '保存失败，请重试' } })
    }
    const input = req.postDataJSON()
    writes.push({ method: req.method(), input })
    rows = [
      {
        ...input,
        podPortNames: delivery.podPortNames,
        podPortCode: delivery.podPortCode,
        destCityNames: delivery.destCityNames,
        id: 7,
        nameLtId: 77,
        displayName: input.names.zh
      }
    ]
    return data(route, req.method() === 'POST' ? 7 : null)
  })
  await page.goto('/base/dlv-route')
  return { queries, writes }
}

test('派送路线按国家筛选并联动城市，保存失败保留输入，增改删局部更新', async ({
  page
}, testInfo) => {
  const { queries, writes } = await setup(page)
  const search = page.getByRole('textbox', { name: '派送路线关键字' })
  await expect(search).toBeVisible({ timeout: 20000 })
  await search.fill('JED-RUH')
  const choose = async (scope, name, label) => {
    await scope.getByRole('combobox', { name }).click()
    await page.locator('.ant-select-dropdown:visible').getByText(label).click()
  }
  const country = page.locator('main').getByRole('combobox', { name: '所在国家' })
  await country.click()
  await country.fill('SAU')
  await page.locator('.ant-select-dropdown:visible').getByText('沙特 Saudi Arabia（SA）').click()
  await expect.poll(() => queries.at(-1)?.get('countryId')).toBe('1')
  await expect.poll(() => queries.at(-1)?.get('keyword')).toBe('JED-RUH')
  await page.getByRole('button', { name: '新增派送路线' }).click()
  const form = page.locator('#dlv-route-editor')
  await expect(form.getByText('沙特 Saudi Arabia（SA）', { exact: true })).toBeVisible()
  await form.getByRole('textbox', { name: '路线编码' }).fill('JED-RUH')
  for (const lang of languages)
    await form.getByLabel('路线名称 · ' + lang.langName).fill(names[lang.langCode])
  await choose(form, '卸货港口', /SAJED/)
  await choose(form, '目的城市', '利雅得')
  await choose(form, '所在国家', /中国/)
  await expect(form.getByText('利雅得', { exact: true })).toHaveCount(0)
  await expect(form.getByText(/SAJED/)).toHaveCount(0)
  await expect(form.getByText(/该国家暂无可用港口/)).toBeVisible()
  await choose(form, '目的城市', '上海')
  await choose(form, '所在国家', /沙特/)
  await choose(form, '卸货港口', /SAJED/)
  await choose(form, '目的城市', '利雅得')
  const save = page.getByRole('button', { name: /^保\s*存$/ })
  await save.click()
  await expect(page.getByText('保存失败，请重试')).toBeVisible()
  await expect(form.getByRole('textbox', { name: '路线编码' })).toHaveValue('JED-RUH')
  await save.click()
  await expect(page.getByText(names.zh, { exact: true })).toBeVisible()
  const routeList = page.locator('main tbody, main article').filter({ hasText: names.zh })
  await expect(routeList).toContainText('沙特 Saudi Arabia（SA）')
  await expect(routeList).not.toContainText('SAU')
  expect(writes[0]).toMatchObject({
    method: 'POST',
    input: {
      code: 'JED-RUH',
      names,
      countryId: 1,
      podPortId: 42,
      destCityId: 3,
      isActived: true,
      sortIndex: 0
    }
  })
  expect(writes[0].input).not.toHaveProperty('nameLtId')
  await expect(search).toHaveValue('JED-RUH')
  await expect(page.locator('.ant-message-notice')).toHaveCount(0)
  await page.screenshot({
    path: testInfo.outputPath('dlv-route-' + testInfo.project.name + '.png')
  })
  if (testInfo.project.name === 'desktop') {
    await expect(page.locator('aside').getByText('派送路线', { exact: true })).toBeVisible()
    const reads = queries.length
    for (const width of [767, 768]) {
      await page.setViewportSize({ width, height: 860 })
      await expect(
        page.locator(width === 767 ? 'article' : 'tbody').getByText(names.zh, { exact: true })
      ).toBeVisible()
    }
    expect(queries.length).toBe(reads)
  } else {
    const card = page.locator('main article').first()
    expect(await card.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  }
  await page.getByRole('button', { name: '编辑' }).click()
  await expect(form.getByText(/SAJED/)).toBeVisible()
  await expect(form.getByLabel('路线名称 · العربية')).toHaveValue(names.ar)
  await form.getByLabel('路线名称 · 中文').fill('吉达至利雅得专线')
  await save.click()
  await expect(page.getByText('吉达至利雅得专线', { exact: true })).toBeVisible()
  expect(writes[1]).toMatchObject({
    method: 'PUT',
    input: { podPortId: 42, destCityId: 3, names: { en: names.en, ar: names.ar } }
  })
  await page.getByRole('button', { name: '删除' }).click()
  await page.locator('.ant-popconfirm .ant-btn-primary').click()
  await expect(page.getByText('吉达至利雅得专线', { exact: true })).toHaveCount(0)
  expect(queries.at(-1).get('countryId')).toBe('1')
  expect(queries.at(-1).get('keyword')).toBe('JED-RUH')
})

for (const lang of ['en', 'ar']) {
  test('派送路线多语言显示 ' + lang, async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' })
    await setup(page, lang)
    await expect(page.locator('html')).toHaveAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr')
    await expect(page.locator('main').getByRole('combobox').first()).toBeVisible({ timeout: 20000 })
    await expect(page.getByText(names[lang], { exact: true }).first()).toBeVisible()
    await expect(page.getByText(delivery.podPortNames[lang], { exact: true }).first()).toBeVisible()
    await expect(
      page.getByText(delivery.destCityNames[lang], { exact: true }).first()
    ).toBeVisible()
    await page
      .getByRole('button', { name: lang === 'ar' ? /تعديل/ : /Edit/ })
      .first()
      .click()
    await expect(page.locator('#dlv-route-editor input[lang=ar]')).toHaveValue(names.ar)
  })
}

test('切换派送站点，按路线查询并联动站点，保存失败保留输入，修改和删除局部刷新', async ({
  page
}, testInfo) => {
  const { queries } = await setup(page)
  const lookup = { id: 7, code: delivery.code, names }
  const station = {
    id: 15,
    cityNames: { zh: '麦加', en: 'Makkah', ar: 'مكة' },
    names: { zh: '北站', en: 'North', ar: 'الشمال' }
  }
  const write = []
  const filters = []
  let rows = []
  let fail = true
  const respond = (route, data) => route.fulfill({ json: { code: 0, data } })
  await page.route('**/bzss/api/base/dlv-station**', (route) => {
    const req = route.request()
    const url = new URL(req.url())
    if (url.pathname.endsWith('/routes'))
      return respond(route, [lookup, { id: 8, code: 'B08', names: { zh: '备用路线' } }])
    if (url.pathname.endsWith('/stations'))
      return respond(route, url.searchParams.get('dlvRouteId') === '7' ? [station] : [])
    if (req.method() === 'GET') {
      filters.push(url.searchParams)
      return respond(route, { items: rows, total: rows.length })
    }
    if (req.method() === 'DELETE') {
      rows = []
      return respond(route, null)
    }
    if (fail) {
      fail = false
      return route.fulfill({ json: { code: 400, message: '该路线已关联此站点' } })
    }
    const input = req.postDataJSON()
    write.push(input)
    rows = [{ id: 29, ...input, route: lookup, station }]
    return respond(route, req.method() === 'POST' ? 29 : null)
  })
  const routesTab = page.getByRole('tab', { name: '派送路线' })
  const stopsTab = page.getByRole('tab', { name: '派送站点' })
  await expect(routesTab).toHaveAttribute('aria-selected', 'true', { timeout: 20000 })
  await page.getByRole('textbox', { name: '派送路线关键字' }).fill('原条件')
  await stopsTab.click()
  const panel = page.getByRole('tabpanel', { name: '派送站点' })
  const choose = async (scope, label, name) => {
    await scope.getByRole('combobox', { name: label, exact: true }).click()
    await page.locator('.ant-select-dropdown:visible').getByText(name).click()
  }
  await choose(panel, '派送路线', /JED-RUH/)
  await expect.poll(() => filters.at(-1)?.get('dlvRouteId')).toBe('7')
  const query = panel.getByRole('textbox', { name: '派送站点关键字' })
  await query.fill('North')
  await query.press('Enter')
  await expect.poll(() => filters.at(-1)?.get('keyword')).toBe('North')
  const routeReads = queries.length
  await panel.getByRole('button', { name: /新增/ }).click()
  const drawer = page.getByRole('dialog')
  await expect(drawer.getByText(/JED-RUH/)).toBeVisible()
  await choose(drawer, '城市站点', /麦加 · 北站/)
  await choose(drawer, '派送路线', /备用路线/)
  await expect(drawer.getByText(/路线所在国家暂无可用站点/)).toBeVisible()
  await expect(drawer.getByText('北站')).toHaveCount(0)
  await choose(drawer, '派送路线', /JED-RUH/)
  await choose(drawer, '城市站点', /麦加 · 北站/)
  await drawer.getByRole('spinbutton').fill('3')
  await drawer.getByRole('textbox', { name: '备注' }).fill('晚班')
  const save = drawer.getByRole('button', { name: /^保\s*存$/ })
  await save.click()
  await expect(drawer.getByText('该路线已关联此站点')).toBeVisible()
  await expect(drawer.getByRole('textbox', { name: '备注' })).toHaveValue('晚班')
  await save.click()
  await expect(panel.getByText('北站', { exact: true })).toBeVisible()
  await expect(panel.getByText('麦加', { exact: true })).toBeVisible()
  expect(write[0]).toEqual({
    dlvRouteId: 7,
    cityStationId: 15,
    sortIndex: 3,
    remark: '晚班',
    isActived: true
  })
  await expect(page.locator('.ant-message-notice')).toHaveCount(0)
  await page.screenshot({
    path: testInfo.outputPath('dlv-station-' + testInfo.project.name + '.png')
  })
  await routesTab.click()
  await expect(page.getByRole('textbox', { name: '派送路线关键字' })).toHaveValue('原条件')
  await stopsTab.click()
  await expect(query).toHaveValue('North')
  await panel.getByRole('button', { name: '编辑' }).click()
  await expect(drawer.getByText('麦加 · 北站', { exact: true })).toBeVisible()
  await drawer.getByRole('textbox', { name: '备注' }).fill('早班')
  await save.click()
  await expect(panel.getByText('早班')).toBeVisible()
  expect(write[1].remark).toBe('早班')
  await panel.getByRole('button', { name: '删除' }).click()
  await page.locator('.ant-popconfirm .ant-btn-primary').click()
  await expect(panel.getByText('北站', { exact: true })).toHaveCount(0)
  expect(filters.at(-1).get('dlvRouteId')).toBe('7')
  expect(queries.length).toBe(routeReads)
})
